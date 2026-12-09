
#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <HTTPClient.h>
#include <SPI.h>
#include <MFRC522.h>
#include <time.h>

// ========== WIFI ==========
const char* WIFI_SSID = "Amar";
const char* WIFI_PASSWORD = "Amar916@";

// ========== A1 BASKET BACKEND ==========
const char* DEVICE_API_KEY = "488f47eb89df05daf85732cf77533562";

const char* ATTENDANCE_URL =
"https://a1-basket-backend.onrender.com/api/attendance/rfid/scan";

// ========== SSL CERTIFICATE ==========
const char* ROOT_CA_CERTIFICATE = R"PEM(
-----BEGIN CERTIFICATE-----
MIIDdTCCAl2gAwIBAgILBAAAAAABFUtaw5QwDQYJKoZIhvcNAQEFBQAwVzELMAkGA1UEBhMCQkUx
GTAXBgNVBAoTEEdsb2JhbFNpZ24gbnYtc2ExEDAOBgNVBAsTB1Jvb3QgQ0ExGzAZBgNVBAMTEkds
b2JhbFNpZ24gUm9vdCBDQTAeFw05ODA5MDExMjAwMDBaFw0yODAxMjgxMjAwMDBaMFcxCzAJBgNV
BAYTAkJFMRkwFwYDVQQKExBHbG9iYWxTaWduIG52LXNhMRAwDgYDVQQLEwdSb290IENBMRswGQYD
VQQDExJHbG9iYWxTaWduIFJvb3QgQ0EwggEiMA0GCSqGSIb3DQEBAQUAA4IBDwAwggEKAoIBAQDa
DuaZjc6j40+Kfvvxi4Mla+pIH/EqsLmVEQS98GPR4mdmzxzdzxtIK+6NiY6arymAZavpxy0Sy6sc
THAHoT0KMM0VjU/43dSMUBUc71DuxC73/OlS8pF94G3VNTCOXkNz8kHp1Wrjsok6Vjk4bwY8iGlb
Kk3Fp1S4bInMm/k8yuX9ifUSPJJ4ltbcdG6TRGHRjcdGsnUOhugZitVtbNV4FpWi6cgKOOvyJBNP
c1STE4U6G7weNLWLBYy5d4ux2x8gkasJU26Qzns3dLlwR5EiUWMWea6xrkEmCMgZK9FGqkjWZCrX
gzT/LCrBbBlDSgeF59N89iFo7+ryUp9/k5DPAgMBAAGjQjBAMA4GA1UdDwEB/wQEAwIBBjAPBgNV
HRMBAf8EBTADAQH/MB0GA1UdDgQWBBRge2YaRQ2XyolQL30EzTSo//z9SzANBgkqhkiG9w0BAQUF
AAOCAQEA1nPnfE920I2/7LqivjTFKDK1fPxsnCwrvQmeU79rXqoRSLblCKOzyj1hTdNGCbM+w6Dj
Y1Ub8rrvrTnhQ7k4o+YviiY776BQVvnGCv04zcQLcFGUl5gE38NflNUVyRRBnMRddWQVDf9VMOyG
j/8N7yy5Y0b2qvzfvGn9LhJIZJrglfCm7ymPAbEVtQwdpf5pLGkkeB6zpxxxYu7KyJesF12KwvhH
hm4qxFYxldBniYUr+WymXUadDKqC5JlR3XC321Y9YeRq4VzW9v493kHMB65jUr9TU/Qr6cf9tveC
X4XSQRjbgbMEHMUfpIBvFSDJ3gyICh3WZlXi/EjJKSZp4A==
-----END CERTIFICATE-----
)PEM";

// ========== ESP32-C3 MINI RFID PINS ==========
#define RFID_SS_PIN   7
#define RFID_SCK_PIN  4
#define RFID_MISO_PIN 5
#define RFID_MOSI_PIN 6
#define RFID_RST_PIN  10

MFRC522 rfid(RFID_SS_PIN, RFID_RST_PIN);

// ========== SCAN SETTINGS ==========
String lastCardUID = "";
unsigned long lastScanTime = 0;

const unsigned long SCAN_COOLDOWN = 15000;

// ========== WIFI CONNECTION ==========
bool connectWiFi() {

  if (WiFi.status() == WL_CONNECTED)
    return true;

  WiFi.mode(WIFI_STA);
  WiFi.setSleep(false);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);

  Serial.print("Connecting to WiFi");

  unsigned long start = millis();

  while (WiFi.status() != WL_CONNECTED &&
         millis() - start < 20000) {

    delay(500);
    Serial.print(".");
  }

  Serial.println();

  if (WiFi.status() == WL_CONNECTED) {

    Serial.println("WiFi Connected!");

    Serial.print("IP Address: ");
    Serial.println(WiFi.localIP());

    return true;
  }

  Serial.println("WiFi Connection Failed!");
  return false;
}

// ========== CLOCK SYNCHRONIZATION ==========
bool synchronizeClock() {

  if (time(nullptr) > 1767225600)
    return true;

  configTime(
    0,
    0,
    "time.google.com",
    "time.cloudflare.com",
    "pool.ntp.org"
  );

  Serial.println("Synchronizing time...");

  unsigned long start = millis();

  while (time(nullptr) <= 1767225600 &&
         millis() - start < 30000) {

    delay(500);
    Serial.print(".");
  }

  Serial.println();

  if (time(nullptr) <= 1767225600) {
    Serial.println("Time synchronization failed!");
    return false;
  }

  Serial.println("Time synchronized!");
  return true;
}

// ========== READ RFID UID ==========
String readCardUID() {

  String uid = "";

  for (byte i = 0; i < rfid.uid.size; i++) {

    if (rfid.uid.uidByte[i] < 0x10)
      uid += "0";

    uid += String(rfid.uid.uidByte[i], HEX);
  }

  uid.toUpperCase();

  return uid;
}

// ========== SEND ATTENDANCE ==========
void sendAttendance(String cardUID) {

  if (!connectWiFi()) {
    Serial.println("WiFi unavailable!");
    return;
  }

  if (!synchronizeClock()) {
    Serial.println("HTTPS time validation failed!");
    return;
  }

  WiFiClientSecure secureClient;

  secureClient.setCACert(ROOT_CA_CERTIFICATE);

  IPAddress backendIP;
  if (WiFi.hostByName("a1-basket-backend.onrender.com", backendIP) != 1) {
    Serial.println("Backend DNS lookup failed.");
    return;
  }
  Serial.print("Backend IP: ");
  Serial.println(backendIP);

  Serial.println("Testing TLS connection...");
  if (!secureClient.connect("a1-basket-backend.onrender.com", 443)) {
    char tlsError[128] = {0};
    int tlsErrorCode = secureClient.lastError(tlsError, sizeof(tlsError));
    Serial.printf("TLS connection failed (%d): %s\n", tlsErrorCode, tlsError);
    return;
  }
  Serial.println("TLS connection succeeded.");
  secureClient.stop();

  HTTPClient http;

  http.setTimeout(15000);

  Serial.println("Connecting to A1 Basket Backend...");

  if (!http.begin(secureClient, ATTENDANCE_URL)) {

    Serial.println("HTTPS initialization failed!");
    return;
  }

  http.addHeader("Content-Type", "application/json");
  http.addHeader("x-device-api-key", DEVICE_API_KEY);

  String payload = "{\"cardUid\":\"" + cardUID + "\"}";

  Serial.println("Sending RFID attendance...");

  int responseCode = http.POST(payload);

  if (responseCode > 0) {

    Serial.print("HTTP Response: ");
    Serial.println(responseCode);

    String response = http.getString();

    Serial.println("Backend Response:");
    Serial.println(response);

    if (responseCode >= 200 && responseCode < 300) {
      Serial.println("ATTENDANCE SUCCESSFULLY SUBMITTED!");
    } else {
      Serial.println("ATTENDANCE REJECTED BY SERVER!");
    }

  } else {

    Serial.print("HTTP Error: ");
    Serial.println(http.errorToString(responseCode));

    char tlsError[128] = {0};
    int tlsErrorCode = secureClient.lastError(tlsError, sizeof(tlsError));
    Serial.printf("TLS detail (%d): %s\n", tlsErrorCode, tlsError);
  }

  http.end();
}

// ========== SETUP ==========
void setup() {

  Serial.begin(115200);

  delay(1000);

  Serial.println();
  Serial.println("==============================");
  Serial.println(" A1 BASKET RFID ATTENDANCE");
  Serial.println(" ESP32-C3 MINI");
  Serial.println("==============================");

  SPI.begin(
    RFID_SCK_PIN,
    RFID_MISO_PIN,
    RFID_MOSI_PIN,
    RFID_SS_PIN
  );

  rfid.PCD_Init();

  Serial.println("RC522 RFID Reader Initialized!");

  connectWiFi();
}

// ========== MAIN LOOP ==========
void loop() {

  if (!rfid.PICC_IsNewCardPresent()) {
    delay(50);
    return;
  }

  if (!rfid.PICC_ReadCardSerial()) {
    delay(50);
    return;
  }

  String cardUID = readCardUID();

  rfid.PICC_HaltA();
  rfid.PCD_StopCrypto1();

  Serial.println();
  Serial.println("RFID CARD DETECTED!");

  Serial.print("Card UID: ");
  Serial.println(cardUID);

  unsigned long currentTime = millis();

  if (cardUID == lastCardUID &&
      currentTime - lastScanTime < SCAN_COOLDOWN) {

    Serial.println("Duplicate scan ignored.");
    return;
  }

  lastCardUID = cardUID;
  lastScanTime = currentTime;

  sendAttendance(cardUID);

  Serial.println("Ready for next card!");
  Serial.println("------------------------------");
}
