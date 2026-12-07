#include <HTTPClient.h>
#include <MFRC522.h>
#include <SPI.h>
#include <WiFi.h>
#include <WiFiClientSecure.h>

const char *WIFI_SSID = "YOUR_WIFI_SSID";
const char *WIFI_PASSWORD = "YOUR_WIFI_PASSWORD";
const char *DEVICE_API_KEY = "SET_THE_SAME_KEY_AS_RFID_DEVICE_API_KEY";
const char *ROOT_CA_CERTIFICATE = "";
const char *ATTENDANCE_URL =
    "https://a1-basket-backend.onrender.com/api/attendance/rfid/scan";

constexpr byte RFID_SS_PIN = 7;
constexpr byte RFID_SCK_PIN = 4;
constexpr byte RFID_MISO_PIN = 5;
constexpr byte RFID_MOSI_PIN = 6;
constexpr byte RFID_RST_PIN = 10;
constexpr unsigned long RFID_SCAN_COOLDOWN_MS = 15000;

MFRC522 rfid(RFID_SS_PIN, RFID_RST_PIN);
String lastCardUid;
unsigned long lastScanAt = 0;

String readCardUid() {
    String uid;
    for (byte index = 0; index < rfid.uid.size; index++) {
        if (rfid.uid.uidByte[index] < 0x10) {
            uid += "0";
        }
        uid += String(rfid.uid.uidByte[index], HEX);
    }
    uid.toUpperCase();
    return uid;
}

bool connectToWifi() {
    if (WiFi.status() == WL_CONNECTED) {
        return true;
    }

    WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
    Serial.print("Connecting to Wi-Fi");

    const unsigned long startedAt = millis();
    while (WiFi.status() != WL_CONNECTED &&
           millis() - startedAt < 15000) {
        delay(300);
        Serial.print(".");
    }
    Serial.println();

    if (WiFi.status() != WL_CONNECTED) {
        Serial.println("Wi-Fi connection failed.");
        return false;
    }

    Serial.println("Wi-Fi connected.");
    return true;
}

void submitAttendanceScan(const String &cardUid) {
    if (String(ROOT_CA_CERTIFICATE).length() == 0) {
        Serial.println("Set ROOT_CA_CERTIFICATE before using the device.");
        return;
    }

    if (String(DEVICE_API_KEY).length() == 0 ||
        String(DEVICE_API_KEY) == "SET_THE_SAME_KEY_AS_RFID_DEVICE_API_KEY") {
        Serial.println("Set DEVICE_API_KEY before using the device.");
        return;
    }

    if (!connectToWifi()) {
        return;
    }

    WiFiClientSecure secureClient;
    secureClient.setCACert(ROOT_CA_CERTIFICATE);

    HTTPClient http;
    http.setTimeout(8000);
    if (!http.begin(secureClient, ATTENDANCE_URL)) {
        Serial.println("Could not start the HTTPS request.");
        return;
    }

    http.addHeader("Content-Type", "application/json");
    http.addHeader("x-device-api-key", DEVICE_API_KEY);

    const String payload = "{\"cardUid\":\"" + cardUid + "\"}";
    const int responseCode = http.POST(payload);
    const String responseBody = http.getString();

    Serial.printf("Attendance API response: %d\n", responseCode);
    Serial.println(responseBody);

    http.end();
}

void setup() {
    Serial.begin(115200);
    SPI.begin(RFID_SCK_PIN, RFID_MISO_PIN, RFID_MOSI_PIN, RFID_SS_PIN);
    rfid.PCD_Init();

    Serial.println("ESP32 RFID attendance reader ready.");
    connectToWifi();
}

void loop() {
    if (!rfid.PICC_IsNewCardPresent() || !rfid.PICC_ReadCardSerial()) {
        delay(50);
        return;
    }

    const String cardUid = readCardUid();
    rfid.PICC_HaltA();
    rfid.PCD_StopCrypto1();

    Serial.print("Scanned card UID: ");
    Serial.println(cardUid);

    const unsigned long now = millis();
    if (cardUid == lastCardUid &&
        now - lastScanAt < RFID_SCAN_COOLDOWN_MS) {
        Serial.println("Duplicate scan ignored.");
        return;
    }

    lastCardUid = cardUid;
    lastScanAt = now;
    submitAttendanceScan(cardUid);
}
