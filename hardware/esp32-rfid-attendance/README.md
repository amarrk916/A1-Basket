# ESP32 RFID attendance

The ESP32 reads an MFRC522 card UID and sends it to the attendance API. The
backend maps the UID to an active employee. The first accepted scan checks the
employee in; a later scan checks them out. Repeated scans within 15 seconds are
rejected.

## Wiring (ESP32-C3 SuperMini)

| MFRC522 | ESP32-C3 SuperMini |
| --- | --- |
| SDA / SS | GPIO 7 |
| SCK | GPIO 4 |
| MOSI | GPIO 6 |
| MISO | GPIO 5 |
| RST | GPIO 10 |
| 3.3V | 3V3 |
| GND | GND |

Use **3.3V**, not 5V, for the MFRC522. These are explicit SPI pins for the
ESP32-C3; GPIO 22 is not available on this chip. The sketch sets these pins in
`SPI.begin()`.

## Setup

1. Install the ESP32 board support and the **MFRC522** library in Arduino IDE.
2. Open `esp32-rfid-attendance.ino` and set `WIFI_SSID` and `WIFI_PASSWORD`.
   ESP32-C3 supports 2.4 GHz Wi-Fi only; use a visible 2.4 GHz network.
3. Generate a long random device key. Set it as `RFID_DEVICE_API_KEY` in the
   Render backend environment, and set the same value in the sketch's
   `DEVICE_API_KEY`. Never commit the real key.
4. Add the HTTPS root CA certificate for `a1-basket-backend.onrender.com` to
   `ROOT_CA_CERTIFICATE`. Certificate verification is required; the sketch
   will not send scans without it.
5. Upload the sketch and open Serial Monitor at 115200 baud. The sketch
   synchronizes its clock before making HTTPS requests and prints Wi-Fi
   diagnostics if it cannot connect. Scan a card and copy its UID from the
   monitor.
6. In the admin **Employees** page, save that UID to the matching employee.
   The UID accepts MFRC522 4-, 7-, and 10-byte cards.
7. Scan the card again. The API response in Serial Monitor should report
   `CHECK_IN` or `CHECK_OUT`, and the record will appear on the Attendance page.

The API endpoint is
`POST /api/attendance/rfid/scan`, authenticated with the
`x-device-api-key` header. Keep the device key private and use HTTPS.
