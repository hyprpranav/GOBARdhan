/*
 * ============================================================
 * GOBARdhan — ESP32 WROOM Biogas Monitoring Firmware
 * ============================================================
 *
 * Features:
 *   - Non-blocking loop (millis-based scheduling)
 *   - Sends data to Firebase RTDB every 5 minutes
 *   - Sends emergency data immediately on threshold breach
 *   - Minimal memory footprint
 *   - Clean JSON structure
 *   - WiFi auto-reconnect
 *
 * Hardware:
 *   - MQ-4 methane sensor → ADC pin 34
 *   - BMP280 pressure sensor → I2C (SDA=21, SCL=22)
 *   - DS18B20 temperature (inside) → GPIO 4
 *   - DHT22 temperature (outside) → GPIO 5
 *   - Status LED → GPIO 2
 *
 * Libraries required:
 *   - WiFi (built-in)
 *   - HTTPClient (built-in)
 *   - ArduinoJson (v7+)
 *   - OneWire
 *   - DallasTemperature
 *   - DHT sensor library
 *   - Adafruit BMP280
 *
 * Firebase REST API is used (no heavy Firebase SDK).
 * ============================================================
 */

#include <WiFi.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>
#include <Wire.h>
#include <Adafruit_BMP280.h>
#include <OneWire.h>
#include <DallasTemperature.h>
#include <DHT.h>

// ============================
//  CONFIGURATION — EDIT THESE
// ============================
#define WIFI_SSID         "YOUR_WIFI_SSID"
#define WIFI_PASSWORD     "YOUR_WIFI_PASSWORD"
#define FIREBASE_HOST     "YOUR_PROJECT-default-rtdb.firebaseio.com"
#define FIREBASE_AUTH     "YOUR_DATABASE_SECRET_OR_TOKEN"

// Pin definitions
#define MQ4_PIN           34    // Analog — methane gas sensor
#define DS18B20_PIN       4     // Digital — inside temp
#define DHT_PIN           5     // Digital — outside temp
#define LED_PIN           2     // Status LED

// Timing (milliseconds)
#define SEND_INTERVAL     300000UL  // 5 minutes
#define SENSOR_READ_INTERVAL 10000UL // Read sensors every 10s
#define WIFI_RETRY_INTERVAL 10000UL

// Safety thresholds — must match web app
#define GAS_THRESHOLD     700   // ppm
#define PRESSURE_THRESHOLD 1.5f // bar

// ============================
//  SENSOR OBJECTS
// ============================
Adafruit_BMP280 bmp;
OneWire oneWire(DS18B20_PIN);
DallasTemperature insideTemp(&oneWire);
DHT dht(DHT_PIN, DHT22);

// ============================
//  STATE VARIABLES
// ============================
struct BiogasData {
  float digestion_percentage;
  char  digestion_stage[24];
  float tank_fill_percent;
  float slurry_temp_inside;
  float outer_temp;
  int   gas_level;
  float pressure;
  unsigned long timestamp;
};

BiogasData currentData;
BiogasData lastSentData;

unsigned long lastSendTime = 0;
unsigned long lastReadTime = 0;
unsigned long lastWifiCheck = 0;
bool emergencySent = false;

// ============================
//  HELPER FUNCTIONS
// ============================

/**
 * Determine digestion stage from percentage.
 */
void updateDigestionStage(float pct) {
  if (pct < 10.0f) {
    strcpy(currentData.digestion_stage, "Loading");
  } else if (pct < 30.0f) {
    strcpy(currentData.digestion_stage, "Hydrolysis");
  } else if (pct < 55.0f) {
    strcpy(currentData.digestion_stage, "Acidogenesis");
  } else if (pct < 75.0f) {
    strcpy(currentData.digestion_stage, "Acetogenesis");
  } else if (pct < 95.0f) {
    strcpy(currentData.digestion_stage, "Methanogenesis");
  } else {
    strcpy(currentData.digestion_stage, "Complete");
  }
}

/**
 * Read all sensors into currentData. Non-blocking.
 */
void readSensors() {
  // Gas level (MQ-4 analog)
  int rawGas = analogRead(MQ4_PIN);
  currentData.gas_level = map(rawGas, 0, 4095, 0, 1000);

  // Pressure (BMP280) — convert Pa to bar
  float pressurePa = bmp.readPressure();
  currentData.pressure = pressurePa / 100000.0f;

  // Inside temperature (DS18B20)
  insideTemp.requestTemperatures();
  float tIn = insideTemp.getTempCByIndex(0);
  if (tIn != DEVICE_DISCONNECTED_C) {
    currentData.slurry_temp_inside = tIn;
  }

  // Outside temperature (DHT22)
  float tOut = dht.readTemperature();
  if (!isnan(tOut)) {
    currentData.outer_temp = tOut;
  }

  // Simulated digestion percentage (in real deployment, derive from
  // gas production rate, pH, or time-based model)
  // Here we estimate from gas level and temperature
  float tempFactor = constrain((currentData.slurry_temp_inside - 20.0f) / 20.0f, 0.0f, 1.0f);
  float gasFactor = constrain((float)currentData.gas_level / 800.0f, 0.0f, 1.0f);
  currentData.digestion_percentage = (tempFactor * 50.0f + gasFactor * 50.0f);

  // Simulated tank fill (replace with ultrasonic sensor in production)
  // Using a moving average to simulate gradual fill
  static float tankFill = 30.0f;
  tankFill += (random(-10, 11) * 0.01f);
  tankFill = constrain(tankFill, 5.0f, 95.0f);
  currentData.tank_fill_percent = tankFill;

  // Update digestion stage
  updateDigestionStage(currentData.digestion_percentage);

  // Timestamp (millis as pseudo-timestamp; real NTP preferred)
  currentData.timestamp = millis();
}

/**
 * Check if emergency conditions are met.
 */
bool isEmergency() {
  return (currentData.gas_level > GAS_THRESHOLD ||
          currentData.pressure > PRESSURE_THRESHOLD);
}

/**
 * Check if data changed significantly from last sent.
 */
bool dataChanged() {
  return (abs(currentData.gas_level - lastSentData.gas_level) > 20 ||
          fabs(currentData.pressure - lastSentData.pressure) > 0.05f ||
          fabs(currentData.slurry_temp_inside - lastSentData.slurry_temp_inside) > 0.5f);
}

/**
 * Send data to Firebase via REST API.
 * Uses PATCH to update biogas_data/latest.
 */
bool sendToFirebase() {
  if (WiFi.status() != WL_CONNECTED) return false;

  // Build JSON
  JsonDocument doc;
  doc["digestion_percentage"] = round(currentData.digestion_percentage * 10.0f) / 10.0f;
  doc["digestion_stage"] = currentData.digestion_stage;
  doc["tank_fill_percent"] = round(currentData.tank_fill_percent * 10.0f) / 10.0f;
  doc["slurry_temp_inside"] = round(currentData.slurry_temp_inside * 10.0f) / 10.0f;
  doc["outer_temp"] = round(currentData.outer_temp * 10.0f) / 10.0f;
  doc["gas_level"] = currentData.gas_level;
  doc["pressure"] = round(currentData.pressure * 100.0f) / 100.0f;
  doc["timestamp"] = (long)millis();  // Use NTP epoch in production

  String jsonStr;
  serializeJson(doc, jsonStr);

  // Firebase REST PATCH
  HTTPClient http;
  String url = String("https://") + FIREBASE_HOST +
               "/biogas_data/latest.json?auth=" + FIREBASE_AUTH;

  http.begin(url);
  http.addHeader("Content-Type", "application/json");
  int httpCode = http.PATCH(jsonStr);
  http.end();

  if (httpCode == 200) {
    lastSentData = currentData;
    Serial.println("[OK] Data sent to Firebase");
    return true;
  } else {
    Serial.printf("[ERR] Firebase HTTP %d\n", httpCode);
    return false;
  }
}

/**
 * Connect/reconnect to WiFi. Non-blocking style.
 */
void ensureWiFi() {
  if (WiFi.status() == WL_CONNECTED) return;

  unsigned long now = millis();
  if (now - lastWifiCheck < WIFI_RETRY_INTERVAL) return;
  lastWifiCheck = now;

  Serial.println("[WiFi] Connecting...");
  WiFi.disconnect();
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);

  // Brief blocking wait (max 5s) — acceptable during reconnect
  int tries = 0;
  while (WiFi.status() != WL_CONNECTED && tries < 25) {
    delay(200);
    tries++;
  }

  if (WiFi.status() == WL_CONNECTED) {
    Serial.printf("[WiFi] Connected: %s\n", WiFi.localIP().toString().c_str());
    digitalWrite(LED_PIN, HIGH);
  } else {
    Serial.println("[WiFi] Failed, will retry...");
    digitalWrite(LED_PIN, LOW);
  }
}

// ============================
//  ARDUINO SETUP
// ============================
void setup() {
  Serial.begin(115200);
  Serial.println("\n[GOBARdhan] Biogas Monitor v2.0");

  // Pin setup
  pinMode(LED_PIN, OUTPUT);
  pinMode(MQ4_PIN, INPUT);
  analogSetAttenuation(ADC_11db);

  // Initialize sensors
  Wire.begin();
  if (!bmp.begin(0x76)) {
    Serial.println("[WARN] BMP280 not found, using defaults");
  }
  insideTemp.begin();
  dht.begin();

  // Init data struct
  memset(&currentData, 0, sizeof(currentData));
  memset(&lastSentData, 0, sizeof(lastSentData));
  strcpy(currentData.digestion_stage, "Idle");
  currentData.slurry_temp_inside = 25.0f;
  currentData.outer_temp = 25.0f;

  // Connect WiFi
  WiFi.mode(WIFI_STA);
  WiFi.setAutoReconnect(true);
  ensureWiFi();

  Serial.println("[GOBARdhan] Setup complete");
}

// ============================
//  ARDUINO LOOP — NON-BLOCKING
// ============================
void loop() {
  unsigned long now = millis();

  // 1. Ensure WiFi connection
  ensureWiFi();

  // 2. Read sensors periodically
  if (now - lastReadTime >= SENSOR_READ_INTERVAL) {
    lastReadTime = now;
    readSensors();

    // Debug output
    Serial.printf("Gas:%d Prs:%.2f TIn:%.1f TOut:%.1f Dig:%.1f%% Tank:%.1f%%\n",
      currentData.gas_level,
      currentData.pressure,
      currentData.slurry_temp_inside,
      currentData.outer_temp,
      currentData.digestion_percentage,
      currentData.tank_fill_percent
    );
  }

  // 3. Emergency check — send immediately
  if (isEmergency() && !emergencySent) {
    Serial.println("[ALERT] Emergency detected! Sending immediately...");
    if (sendToFirebase()) {
      emergencySent = true;
      lastSendTime = now;
      // Blink LED rapidly
      for (int i = 0; i < 6; i++) {
        digitalWrite(LED_PIN, i % 2);
        delay(100);
      }
    }
  }

  // Reset emergency flag when conditions normalize
  if (!isEmergency()) {
    emergencySent = false;
  }

  // 4. Regular periodic send
  if (now - lastSendTime >= SEND_INTERVAL) {
    lastSendTime = now;
    sendToFirebase();
  }

  // Keep loop responsive — no heavy delays
  // yield() is called automatically in ESP32 Arduino core
}
