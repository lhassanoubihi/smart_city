/*
 * THE SMART CITY — one-board Wokwi reference firmware
 * ---------------------------------------------------
 * Simulation mode (default): REAL_MQTT = 0
 *   Reads Wokwi sensors when available, uses documented synthetic fallbacks,
 *   prints JSON telemetry on Serial, and accepts JSON commands on Serial.
 *
 * HiveMQ mode: REAL_MQTT = 1
 *   Connects to Wokwi-GUEST (channel 6), then MQTT over TLS on port 8883.
 *   Publishes telemetry/status/alerts/rfid/predictions and subscribes to
 *   iot/groupe07/commands. Credentials must be supplied in a local secrets.h;
 *   this file deliberately contains no HiveMQ username or password.
 *
 * Copy this file and diagram.json into one Wokwi ESP32 Arduino project.
 * Install the libraries listed in libraries.txt before starting simulation.
 */

#include <Arduino.h>
#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <PubSubClient.h>
#include <ArduinoJson.h>
#include <DHTesp.h>
#include <Wire.h>
#include <SPI.h>
#include <ESP32Servo.h>
#include <OneWire.h>
#include <DallasTemperature.h>
#include <Adafruit_MPU6050.h>
#include <Adafruit_BMP085.h>
#include <MFRC522.h>
#include <LiquidCrystal_I2C.h>
#include <math.h>

#if __has_include("secrets.h")
#include "secrets.h"
#endif

#ifndef REAL_MQTT
#define REAL_MQTT 0
#endif
#ifndef WIFI_SSID
#define WIFI_SSID "Wokwi-GUEST"
#endif
#ifndef WIFI_PASSWORD
#define WIFI_PASSWORD ""
#endif
#ifndef WIFI_CHANNEL
#define WIFI_CHANNEL 6
#endif
#ifndef MQTT_HOST
#define MQTT_HOST "your-broker.hivemq.cloud"
#endif
#ifndef MQTT_PORT
#define MQTT_PORT 8883
#endif
#ifndef MQTT_TOPIC_PREFIX
#define MQTT_TOPIC_PREFIX "iot/groupe07"
#endif
#ifndef MQTT_DEVICE_ID
#define MQTT_DEVICE_ID "smart-city-esp32"
#endif
#ifndef MQTT_TLS_INSECURE
#define MQTT_TLS_INSECURE 0
#endif
#ifndef MQTT_CA_CERT
#define MQTT_CA_CERT ""
#endif

// Pin map matches diagram.json. The DevKit V1 does not expose GPIO6..GPIO11.
constexpr uint8_t DHT_PIN = 4;
constexpr uint8_t PARKING_TRIG = 16;  // Wokwi pin RX2
constexpr uint8_t PARKING_ECHO = 17;  // Wokwi pin TX2; divided to 3.3 V
constexpr uint8_t PIR_PIN = 27;
constexpr uint8_t LDR_PIN = 34;
constexpr uint8_t MQ2_PIN = 35;
constexpr uint8_t TANK_PIN = 32;      // potentiometer substitute for level
constexpr uint8_t SOIL_PIN = 36;      // Wokwi pin VP
constexpr uint8_t WIND_PIN = 39;      // Wokwi pin VN
constexpr uint8_t DS18B20_PIN = 26;
constexpr uint8_t I2C_SDA = 21;
constexpr uint8_t I2C_SCL = 22;
constexpr uint8_t RFID_SCK = 18;
constexpr uint8_t RFID_MISO = 19;
constexpr uint8_t RFID_MOSI = 23;
constexpr uint8_t RFID_SS = 5;
constexpr uint8_t RFID_RST = 33;
constexpr uint8_t SHIFT_DS = 25;
constexpr uint8_t SHIFT_SHCP = 13;
constexpr uint8_t SHIFT_STCP = 14;
constexpr uint8_t SERVO_PIN = 15;
constexpr uint8_t BUZZER_PIN = 12;

// Wokwi's potentiometer attribute is a normalized 0..1023 control, while the
// ESP32's default 12-bit analogRead returns 0..4095. The simulator scales the
// control to that ADC range; the firmware explicitly requests 12-bit resolution.
// Initial 638/512/350 controls therefore represent about 62% tank, 50% soil and
// 14 km/h wind (not 14% of the 40 km/h wind full scale).
constexpr float ADC_FULL_SCALE = 4095.0;

DHTesp dht;
Adafruit_MPU6050 mpu;
Adafruit_BMP085 bmp;
OneWire oneWire(DS18B20_PIN);
DallasTemperature ds18b20(&oneWire);
MFRC522 rfid(RFID_SS, RFID_RST);
LiquidCrystal_I2C lcd(0x27, 16, 2);
Servo barrierServo;
WiFiClientSecure secureClient;
PubSubClient mqtt(secureClient);

struct SystemState {
  bool on;
  float level;
};

// Fictitious badges only. Authorization is evaluated again by the backend for
// a real deployment; an RFID UID by itself is not a security boundary.
struct BadgeDemo {
  const char* uid;
  const char* holder;
  const char* role;
  const char* scope;
  bool authorized;
};

const BadgeDemo BADGES[] = {
  {"01020304", "Demo resident", "Resident", "Meadow Row door", true},
  {"11223344", "Demo operator", "Operator", "Glass Fields pump", true},
  {"55667788", "Demo manager", "Manager", "Civic Heart access", true},
  {"AABBCCDD", "Demo red card", "Unregistered", "None", false}
};
constexpr uint8_t BADGE_COUNT = sizeof(BADGES) / sizeof(BADGES[0]);

struct AccessEvent {
  unsigned long timestamp;
  String uid;
  String role;
  String scope;
  bool allowed;
};
AccessEvent accessLog[16];
uint8_t accessLogCount = 0;

const BadgeDemo* findBadge(const String& uid) {
  for (uint8_t i = 0; i < BADGE_COUNT; ++i) {
    if (uid == BADGES[i].uid) return &BADGES[i];
  }
  return nullptr;
}

void recordAccess(const String& uid, const BadgeDemo* badge, bool allowed) {
  if (accessLogCount < 16) {
    AccessEvent& event = accessLog[accessLogCount++];
    event.timestamp = millis() / 1000;
    event.uid = uid;
    event.role = badge ? badge->role : "Unregistered";
    event.scope = badge ? badge->scope : "None";
    event.allowed = allowed;
  } else {
    for (uint8_t i = 1; i < 16; ++i) accessLog[i - 1] = accessLog[i];
    AccessEvent& event = accessLog[15];
    event.timestamp = millis() / 1000;
    event.uid = uid;
    event.role = badge ? badge->role : "Unregistered";
    event.scope = badge ? badge->scope : "None";
    event.allowed = allowed;
  }
  Serial.print("[access] ");
  Serial.print(uid);
  Serial.print(" role=");
  Serial.print(badge ? badge->role : "Unregistered");
  Serial.print(" allowed=");
  Serial.println(allowed ? "true" : "false");
}

const char* SYSTEM_IDS[] = {
  "home-lights", "hvac", "door", "line", "highbay", "anomaly",
  "solar", "turbines", "battery", "irrigation", "growlights",
  "barrier", "chargers", "air", "streetlights", "shuttle", "cctv",
  "store", "studio", "health", "school"
};
constexpr uint8_t SYSTEM_COUNT = sizeof(SYSTEM_IDS) / sizeof(SYSTEM_IDS[0]);
SystemState systems[SYSTEM_COUNT];
unsigned long manualUntil[SYSTEM_COUNT];

struct CityReadings {
  float temperature = 24.0;
  float humidity = 45.0;
  float pressure = 1013.25;
  float light = 500.0;
  float gas = 214.0;
  float soil = 0.50;
  float wind = 14.0;
  float vibration = 0.08;
  float motorTemperature = 44.0;
  float parkingDistance = 80.0;
  float tankLevel = 62.0;
  float co2 = 620.0;
  float noise = 48.0;
  float queue = 7.0;
  float occupancy = 24.0;
  float current = 18.0;
  bool presence = false;
};
CityReadings readings;

float cityTarget = 22.0;
String cityTime = "dusk";
String commandsTopic;
String lastRfidUid = "";
String lastCommandId = "";
unsigned long lastTelemetry = 0;
unsigned long lastStatus = 0;
unsigned long lastPrediction = 0;
unsigned long lastSensorRead = 0;
unsigned long lastRules = 0;
unsigned long lastAlertCheck = 0;
unsigned long lastMqttRetry = 0;
unsigned long lastLcdUpdate = 0;
unsigned long rfidDeniedUntil = 0;
unsigned long doorOpenedUntil = 0;
uint8_t lastAlertMask = 0;
bool mqttConfigReady = false;
bool lcdReady = false;

float clampFloat(float value, float low, float high) {
  return value < low ? low : value > high ? high : value;
}

float wave(float base, float amplitude, unsigned long period) {
  return base + sin((millis() % period) * 6.2831853 / period) * amplitude;
}

float maxFloat(float a, float b) {
  return a > b ? a : b;
}

int systemIndex(const char* id) {
  if (!id) return -1;
  for (uint8_t i = 0; i < SYSTEM_COUNT; ++i) {
    if (strcmp(SYSTEM_IDS[i], id) == 0) return i;
  }
  return -1;
}

bool manualExpired(const char* id) {
  int index = systemIndex(id);
  return index < 0 || millis() >= manualUntil[index];
}

float systemLevel(const char* id) {
  int index = systemIndex(id);
  return index >= 0 && systems[index].on ? systems[index].level : 0.0;
}

void setSystem(uint8_t index, bool on, float level, bool manual = true) {
  if (index >= SYSTEM_COUNT) return;
  systems[index].on = on;
  systems[index].level = clampFloat(level, 0.0, 1.0);
  if (manual) manualUntil[index] = millis() + 30000;
}

void setSystem(const char* id, bool on, float level, bool manual = true) {
  setSystem(systemIndex(id), on, level, manual);
}

String topicFor(const char* suffix) {
  return String(MQTT_TOPIC_PREFIX) + "/" + suffix;
}

void publishPayload(const char* suffix, const String& payload) {
#if REAL_MQTT
  // PubSubClient 2.8 publishes QoS 0. The dashboard proxy publishes commands
  // with QoS 1 and the firmware subscribes to commands with QoS 1 below.
  if (mqtt.connected()) mqtt.publish(topicFor(suffix).c_str(), payload.c_str(), false);
#else
  Serial.print("[simulation] ");
  Serial.print(suffix);
  Serial.print(" ");
  Serial.println(payload);
#endif
}

void publishAck(const char* commandId, const char* system, const char* status) {
  StaticJsonDocument<512> doc;
  doc["commandId"] = commandId;
  doc["device"] = MQTT_DEVICE_ID;
  doc["system"] = system;
  doc["status"] = status;
  doc["timestamp"] = millis() / 1000;
  String payload;
  serializeJson(doc, payload);
  publishPayload("ack", payload);
}

void publishStatus(bool online = true) {
  StaticJsonDocument<512> doc;
  doc["device"] = MQTT_DEVICE_ID;
  doc["online"] = online;
  doc["rssi"] = WiFi.status() == WL_CONNECTED ? WiFi.RSSI() : 0;
  doc["uptime_s"] = millis() / 1000;
  doc["mode"] = REAL_MQTT ? "hivemq" : "simulation";
  String payload;
  serializeJson(doc, payload);
  publishPayload("status", payload);
}

void publishTelemetry() {
  StaticJsonDocument<2048> doc;
  doc["device"] = MQTT_DEVICE_ID;
  doc["timestamp"] = millis() / 1000;
  doc["air-temp"] = readings.temperature;
  doc["air-rh"] = readings.humidity;
  doc["pressure"] = readings.pressure;
  doc["lux"] = readings.light;
  doc["gas"] = readings.gas;
  doc["soil"] = readings.soil * 100.0;
  doc["wind"] = readings.wind;
  doc["vibration"] = readings.vibration * 1000.0;
  doc["motor-temp"] = readings.motorTemperature;
  doc["distance"] = readings.parkingDistance;
  doc["tank"] = readings.tankLevel;
  doc["presence"] = readings.presence ? 1 : 0;
  doc["co2"] = readings.co2;
  doc["noise"] = readings.noise;
  doc["queue"] = readings.queue;
  doc["occupancy"] = readings.occupancy;
  doc["current"] = readings.current;
  doc["slots"] = readings.parkingDistance > 20 ? 6 : 5;
  String payload;
  serializeJson(doc, payload);
  publishPayload("telemetry", payload);
}

void publishPrediction() {
  // Transparent local heuristic, not a trained scikit-learn model.
  // Replace this section with versioned model inference for the course deliverable.
  StaticJsonDocument<512> doc;
  doc["device"] = MQTT_DEVICE_ID;
  doc["model"] = "local-rules-v1";
  doc["occupancy_probability"] = clampFloat(0.15 + (readings.presence ? 0.65 : 0.0) + (readings.light < 800 ? 0.1 : 0.0), 0.0, 0.99);
  doc["load_kw"] = 80.0 + systemLevel("line") * 62.0 + systemLevel("chargers") * 34.0 + systemLevel("hvac") * 10.0;
  doc["timestamp"] = millis() / 1000;
  String payload;
  serializeJson(doc, payload);
  publishPayload("predictions", payload);
}

void publishAlert(uint8_t bit, const char* rule, const char* text, const char* district, const char* severity) {
  if ((lastAlertMask & bit) != 0) return;
  StaticJsonDocument<512> doc;
  doc["device"] = MQTT_DEVICE_ID;
  doc["rule"] = rule;
  doc["text"] = text;
  doc["district"] = district;
  doc["severity"] = severity;
  doc["timestamp"] = millis() / 1000;
  String payload;
  serializeJson(doc, payload);
  publishPayload("alerts", payload);
  lastAlertMask |= bit;
}

void checkAlerts() {
  if (readings.gas > 500.0) publishAlert(1, "gas-index", "Synthetic gas alert — MQ-2 digital threshold active", "residential", "warn");
  if (readings.vibration > 0.25) publishAlert(2, "vibration>p95", "Factory spindle vibration anomaly", "industry", "critical");
  if (readings.tankLevel < 15.0) publishAlert(4, "tank<15%", "Water tank below 15 percent", "agri", "warn");
  if (readings.soil < 0.30) publishAlert(8, "soil<30%", "Soil moisture below 30 percent", "agri", "info");
  uint8_t active = 0;
  if (readings.gas > 500.0) active |= 1;
  if (readings.vibration > 0.25) active |= 2;
  if (readings.tankLevel < 15.0) active |= 4;
  if (readings.soil < 0.30) active |= 8;
  // Clearing a threshold rearms its next rising edge.
  lastAlertMask = active;
}

float readUltrasonic(uint8_t trig, uint8_t echo) {
  digitalWrite(trig, LOW);
  delayMicroseconds(2);
  digitalWrite(trig, HIGH);
  delayMicroseconds(10);
  digitalWrite(trig, LOW);
  unsigned long duration = pulseIn(echo, HIGH, 30000);
  return duration == 0 ? -1.0 : duration / 58.0;
}

void lcdLine(uint8_t row, const String& value) {
  if (!lcdReady) return;
  String line = value.substring(0, 16);
  while (line.length() < 16) line += ' ';
  lcd.setCursor(0, row);
  lcd.print(line);
}

void updateLcd() {
  if (!lcdReady) return;
  lcdLine(0, String("CITY 07 ") + (REAL_MQTT ? "MQTT" : "SIM"));
  char measurements[32];
  snprintf(measurements, sizeof(measurements), "T:%.1fC H:%.0f%%",
           readings.temperature, readings.humidity);
  lcdLine(1, measurements);
}

void readSensors() {
  TempAndHumidity dhtValues = dht.getTempAndHumidity();
  float t = dhtValues.temperature;
  float h = dhtValues.humidity;
  if (!isnan(t) && t > -40 && t < 80) readings.temperature = t;
  else readings.temperature = wave(23.0, 2.0, 120000);
  if (!isnan(h) && h >= 0 && h <= 100) readings.humidity = h;
  else readings.humidity = wave(46.0, 5.0, 150000);

  float parking = readUltrasonic(PARKING_TRIG, PARKING_ECHO);
  readings.parkingDistance = parking > 0 ? parking : wave(80.0, 35.0, 90000);
  readings.tankLevel = clampFloat(analogRead(TANK_PIN) / ADC_FULL_SCALE * 100.0, 0.0, 100.0);
  readings.presence = digitalRead(PIR_PIN) == HIGH;
  int ldr = analogRead(LDR_PIN);
  readings.light = clampFloat(10000.0 - ldr * 2.4, 0.0, 10000.0);
  // DOUT is used instead of the 5 V analog output so the ESP32 input is never
  // driven directly by the MQ-2's 5 V supply. This is a relative demo index,
  // not a calibrated ppm measurement.
  bool gasAlert = digitalRead(MQ2_PIN) == LOW;
  readings.gas = gasAlert ? 650.0 : 214.0;
  int soil = analogRead(SOIL_PIN);
  readings.soil = clampFloat(soil / ADC_FULL_SCALE, 0.0, 1.0);
  int wind = analogRead(WIND_PIN);
  readings.wind = clampFloat(wind / ADC_FULL_SCALE * 40.0, 0.0, 40.0);

  sensors_event_t acceleration;
  if (mpu.getAccelerometerSensor() != nullptr) {
    mpu.getAccelerometerSensor()->getEvent(&acceleration);
    float x = acceleration.acceleration.x;
    float y = acceleration.acceleration.y;
    float z = acceleration.acceleration.z;
    float magnitude = sqrt(x * x + y * y + z * z);
    readings.vibration = clampFloat((magnitude - 9.80665) / 9.80665, 0.0, 2.0);
  } else {
    readings.vibration = wave(0.08, 0.04, 70000);
  }

  ds18b20.requestTemperatures();
  float motorTemperature = ds18b20.getTempCByIndex(0);
  readings.motorTemperature = motorTemperature != DEVICE_DISCONNECTED_C ? motorTemperature : wave(44.0, 2.0, 100000);
  float pressure = bmp.readPressure() / 100.0;
  if (pressure > 300 && pressure < 1100) readings.pressure = pressure;
  readings.co2 = clampFloat(600.0 + readings.occupancy * 8.0 + sin(millis() / 20000.0) * 40.0, 400.0, 1200.0);
  readings.noise = clampFloat(45.0 + systemLevel("line") * 20.0 + sin(millis() / 17000.0) * 3.0, 35.0, 90.0);
  readings.queue = clampFloat(5.0 + systemLevel("store") * 8.0 + sin(millis() / 25000.0) * 2.0, 0.0, 20.0);
  readings.occupancy = clampFloat(18.0 + (readings.presence ? 12.0 : 0.0) + sin(millis() / 30000.0) * 4.0, 0.0, 50.0);
  readings.current = 12.0 + systemLevel("line") * 45.0 + systemLevel("chargers") * 25.0 + systemLevel("hvac") * 8.0;
}

void applyLocalRules() {
  // Manual MQTT/Serial commands hold priority for 30 seconds.
  if (manualExpired("home-lights")) {
    bool on = readings.presence || readings.light < 900.0;
    setSystem("home-lights", on, on ? 0.75 : 0.15, false);
  }
  if (manualExpired("irrigation")) {
    bool water = readings.soil < 0.35 && readings.tankLevel > 15.0;
    setSystem("irrigation", water, water ? 0.65 : 0.0, false);
  }
  if (manualExpired("streetlights")) {
    bool on = readings.light < 800.0 || cityTime == "night" || cityTime == "dusk";
    setSystem("streetlights", on, on ? 0.8 : 0.1, false);
  }
  if (manualExpired("barrier")) {
    setSystem("barrier", readings.parkingDistance < 120.0, 0.5, false);
  }
}

void writeOutputPattern(uint8_t pattern) {
  digitalWrite(SHIFT_STCP, LOW);
  shiftOut(SHIFT_DS, SHIFT_SHCP, MSBFIRST, pattern);
  digitalWrite(SHIFT_STCP, HIGH);
  delayMicroseconds(5);
  digitalWrite(SHIFT_STCP, LOW);
}

void applyActuators() {
  // Q0..Q5: home, factory, agriculture, energy, civic and street LEDs.
  uint8_t pattern = 0;
  if (systemLevel("home-lights") > 0.05) pattern |= 1 << 0;
  float factory = maxFloat(systemLevel("line"), maxFloat(systemLevel("highbay"), systemLevel("anomaly") * 0.35f));
  if (factory > 0.05) pattern |= 1 << 1;
  if (systemLevel("growlights") > 0.05) pattern |= 1 << 2;
  float energy = maxFloat(systemLevel("solar"), maxFloat(systemLevel("turbines"), maxFloat(systemLevel("battery"), systemLevel("chargers"))));
  if (energy > 0.05) pattern |= 1 << 3;
  float civic = maxFloat(systemLevel("cctv"), maxFloat(systemLevel("store"), maxFloat(systemLevel("studio"), maxFloat(systemLevel("health"), systemLevel("school")))));
  if (civic > 0.05) pattern |= 1 << 4;
  if (systemLevel("streetlights") > 0.05) pattern |= 1 << 5;

  // Q6/Q7: pump and fan relays. The tank interlock prevents dry running.
  bool pump = systemLevel("irrigation") > 0.05 && readings.tankLevel > 15.0;
  bool fan = systemLevel("hvac") > 0.05 && readings.temperature > cityTarget + 0.8;
  if (pump) pattern |= 1 << 6;
  if (fan) pattern |= 1 << 7;
  writeOutputPattern(pattern);

  int barrierIndex = systemIndex("barrier");
  int doorIndex = systemIndex("door");
  bool open = (barrierIndex >= 0 && systems[barrierIndex].on) || (doorIndex >= 0 && systems[doorIndex].on);
  barrierServo.write(open ? 90 : 0);

  bool alert = readings.gas > 500.0 || readings.vibration > 0.25 || readings.tankLevel < 15.0 || millis() < rfidDeniedUntil;
  if (alert) tone(BUZZER_PIN, 2000);
  else noTone(BUZZER_PIN);
}

void handleCommand(const String& payload) {
  StaticJsonDocument<1024> doc;
  if (deserializeJson(doc, payload) != DeserializationError::Ok) return;
  const char* device = doc["device"] | "";
  if (strlen(device) > 0 && strcmp(device, MQTT_DEVICE_ID) != 0) return;
  const char* action = doc["action"] | "";
  const char* system = doc["system"] | "";
  const char* commandId = doc["commandId"] | "";

  // The broker/dashboard contract supplies a unique commandId. Keep the last
  // one in memory so a retransmitted MQTT command is not applied twice.
  if (commandId[0] != '\0') {
    if (lastCommandId == commandId) {
      publishAck(commandId, system, "duplicate");
      return;
    }
    lastCommandId = commandId;
  }

  if (strcmp(action, "set_system") == 0) {
    int index = systemIndex(system);
    if (index < 0) {
      publishAck(commandId, system, "unknown_system");
      return;
    }
    bool on = doc["value"]["on"] | systems[index].on;
    float level = doc["value"]["level"] | systems[index].level;
    if (isnan(level)) {
      publishAck(commandId, system, "invalid_level");
      return;
    }
    setSystem(index, on, level, true);
    if (index == systemIndex("door")) doorOpenedUntil = 0;
    applyActuators();
    publishAck(commandId, system, "ok");
  } else if (strcmp(action, "set_target") == 0) {
    float target = doc["value"]["target"] | cityTarget;
    if (isnan(target)) {
      publishAck(commandId, system, "invalid_target");
      return;
    }
    cityTarget = clampFloat(target, 16.0, 28.0);
    publishAck(commandId, system, "ok");
  } else if (strcmp(action, "set_time") == 0) {
    String requestedTime = String(doc["value"]["time"] | "dusk");
    if (requestedTime != "day" && requestedTime != "dusk" && requestedTime != "night") {
      publishAck(commandId, system, "invalid_time");
      return;
    }
    cityTime = requestedTime;
    publishAck(commandId, system, "ok");
  } else if (strcmp(action, "reset") == 0) {
    // Safe demonstration reset: switch every logical system off. Local rules
    // resume after their manual hold expires.
    for (uint8_t i = 0; i < SYSTEM_COUNT; ++i) setSystem(i, false, 0.0, true);
    doorOpenedUntil = 0;
    applyActuators();
    publishAck(commandId, system, "ok");
  } else {
    publishAck(commandId, system, "unknown_action");
  }
}

void onMqttMessage(char* topic, byte* payload, unsigned int length) {
  String message;
  message.reserve(length + 1);
  for (unsigned int i = 0; i < length; ++i) message += (char)payload[i];
  if (strcmp(topic, commandsTopic.c_str()) == 0) handleCommand(message);
  else Serial.println(message);
}

void connectWifi() {
  if (WiFi.status() == WL_CONNECTED) return;
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD, WIFI_CHANNEL);
  unsigned long started = millis();
  Serial.print("WiFi");
  while (WiFi.status() != WL_CONNECTED && millis() - started < 15000) {
    delay(250);
    Serial.print(".");
  }
  Serial.println();
}

void setupMqtt() {
  if (strlen(MQTT_CA_CERT) > 0) secureClient.setCACert(MQTT_CA_CERT);
  else if (MQTT_TLS_INSECURE) secureClient.setInsecure();
  else {
    Serial.println("MQTT_CA_CERT is required; refusing unverified TLS");
    mqttConfigReady = false;
    return;
  }
  mqtt.setServer(MQTT_HOST, MQTT_PORT);
  mqtt.setCallback(onMqttMessage);
  mqtt.setBufferSize(4096);
  mqtt.setKeepAlive(60);
  mqtt.setSocketTimeout(15);
  commandsTopic = topicFor("commands");
#if defined(MQTT_USERNAME) && defined(MQTT_PASSWORD)
  mqttConfigReady = strlen(MQTT_USERNAME) > 0 && strlen(MQTT_PASSWORD) > 0 && strstr(MQTT_HOST, "your-broker") == nullptr;
#else
  mqttConfigReady = false;
  Serial.println("Define MQTT_USERNAME and MQTT_PASSWORD in local secrets.h for real MQTT");
#endif
}

void reconnectMqtt() {
  if (!mqttConfigReady || WiFi.status() != WL_CONNECTED || mqtt.connected()) return;
  if (millis() - lastMqttRetry < 5000) return;
  lastMqttRetry = millis();
  Serial.print("MQTT ");
#if defined(MQTT_USERNAME) && defined(MQTT_PASSWORD)
  String willTopic = topicFor("status");
  String willPayload = String("{\"device\":\"") + MQTT_DEVICE_ID + "\",\"online\":false}";
  if (mqtt.connect(MQTT_DEVICE_ID, MQTT_USERNAME, MQTT_PASSWORD, willTopic.c_str(), 1, true, willPayload.c_str())) {
    Serial.println("connected");
    mqtt.subscribe(commandsTopic.c_str(), 1);
    publishStatus(true);
  } else {
    Serial.print("failed rc=");
    Serial.println(mqtt.state());
  }
#endif
}

void handleSerialCommands() {
  while (Serial.available() > 0) {
    String line = Serial.readStringUntil('\n');
    line.trim();
    if (line.length() == 0) continue;
    handleCommand(line);
  }
}

void setup() {
  Serial.begin(115200);
  // Keep the ADC range explicit: Wokwi's 0..1023 knob attribute is normalized
  // to the ESP32's 12-bit 0..4095 analogRead range in the simulator.
  analogReadResolution(12);
  pinMode(PARKING_TRIG, OUTPUT);
  pinMode(PARKING_ECHO, INPUT);
  pinMode(PIR_PIN, INPUT);
  pinMode(LDR_PIN, INPUT);
  pinMode(MQ2_PIN, INPUT);
  pinMode(TANK_PIN, INPUT);
  pinMode(SOIL_PIN, INPUT);
  pinMode(WIND_PIN, INPUT);
  pinMode(SHIFT_DS, OUTPUT);
  pinMode(SHIFT_SHCP, OUTPUT);
  pinMode(SHIFT_STCP, OUTPUT);
  pinMode(SERVO_PIN, OUTPUT);
  pinMode(BUZZER_PIN, OUTPUT);
  digitalWrite(SHIFT_DS, LOW);
  digitalWrite(SHIFT_SHCP, LOW);
  digitalWrite(SHIFT_STCP, LOW);
  digitalWrite(SERVO_PIN, LOW);
  digitalWrite(BUZZER_PIN, LOW);
  writeOutputPattern(0);

  Wire.begin(I2C_SDA, I2C_SCL);
  lcd.begin(16, 2);
  lcd.backlight();
  lcdReady = true;
  updateLcd();
  SPI.begin(RFID_SCK, RFID_MISO, RFID_MOSI, RFID_SS);
  rfid.PCD_Init();
  dht.setup(DHT_PIN, DHTesp::DHT22);
  if (!mpu.begin()) Serial.println("MPU6050 not found — synthetic vibration enabled");
  if (!bmp.begin()) Serial.println("BMP180 not found — synthetic pressure enabled");
  ds18b20.begin();
  barrierServo.attach(SERVO_PIN);
  barrierServo.write(0);

  for (uint8_t i = 0; i < SYSTEM_COUNT; ++i) {
    systems[i] = {true, 0.5};
    manualUntil[i] = 0;
  }
  setSystem("home-lights", true, 0.72, false);
  setSystem("line", true, 0.68, false);
  setSystem("highbay", true, 0.85, false);
  setSystem("solar", true, 0.6, false);
  setSystem("turbines", true, 0.55, false);
  setSystem("battery", true, 0.7, false);
  setSystem("growlights", true, 0.55, false);
  setSystem("streetlights", true, 0.8, false);

#if REAL_MQTT
  connectWifi();
  setupMqtt();
#else
  commandsTopic = topicFor("commands");
  Serial.println("SMART_CITY_SIMULATION — set REAL_MQTT=1 for HiveMQ");
  Serial.println("Serial command: {\"device\":\"smart-city-esp32\",\"system\":\"home-lights\",\"action\":\"set_system\",\"value\":{\"on\":true,\"level\":0.8}}");
#endif
  lastSensorRead = millis();
  lastLcdUpdate = millis();
  lastTelemetry = millis() - 5000;
  lastStatus = millis() - 10000;
  lastPrediction = millis() - 30000;
}

void loop() {
#if REAL_MQTT
  if (WiFi.status() != WL_CONNECTED) connectWifi();
  reconnectMqtt();
  mqtt.loop();
#endif
  handleSerialCommands();

  unsigned long now = millis();
  // DHT22 needs at least two seconds between samples; use a 2.5 s cycle for
  // the whole compact sensor group rather than reading it too frequently.
  if (now - lastSensorRead >= 2500) {
    readSensors();
    lastSensorRead = now;
  }
  if (now - lastRules >= 500) {
    applyLocalRules();
    applyActuators();
    lastRules = now;
  }
  if (doorOpenedUntil > 0 && now >= doorOpenedUntil) {
    setSystem("door", false, 0.0, false);
    doorOpenedUntil = 0;
    applyActuators();
  }
  if (now - lastLcdUpdate >= 2000) {
    updateLcd();
    lastLcdUpdate = now;
  }
  if (now - lastTelemetry >= 5000) {
    publishTelemetry();
    lastTelemetry = now;
  }
  if (now - lastStatus >= 10000) {
    publishStatus(true);
    lastStatus = now;
  }
  if (now - lastPrediction >= 30000) {
    publishPrediction();
    lastPrediction = now;
  }
  if (now - lastAlertCheck >= 2000) {
    checkAlerts();
    lastAlertCheck = now;
  }

  // Fictitious demonstration badges only; no personal data is published.
  // The local ring buffer is a demonstration journal; the course backend
  // remains responsible for durable, authenticated access logging.
  if (rfid.PICC_IsNewCardPresent() && rfid.PICC_ReadCardSerial()) {
    String uid;
    for (uint8_t i = 0; i < rfid.uid.size; ++i) {
      if (rfid.uid.uidByte[i] < 0x10) uid += "0";
      uid += String(rfid.uid.uidByte[i], HEX);
    }
    uid.toUpperCase();
    if (uid != lastRfidUid) {
      lastRfidUid = uid;
      const BadgeDemo* badge = findBadge(uid);
      bool authenticated = badge != nullptr && badge->authorized;
      bool allowed = authenticated && strcmp(badge->scope, "Meadow Row door") == 0;
      if (!allowed) rfidDeniedUntil = millis() + 3000;
      if (allowed) {
        setSystem("door", true, 1.0, true);
        doorOpenedUntil = millis() + 5000;
        applyActuators();
      }
      recordAccess(uid, badge, allowed);
      StaticJsonDocument<512> doc;
      doc["device"] = MQTT_DEVICE_ID;
      doc["event"] = "access";
      doc["uid"] = uid;
      doc["holder"] = badge ? badge->holder : "Unknown badge";
      doc["role"] = badge ? badge->role : "Unregistered";
      doc["scope"] = badge ? badge->scope : "None";
      doc["authenticated"] = authenticated;
      doc["allowed"] = allowed;
      doc["timestamp"] = millis() / 1000;
      String payload;
      serializeJson(doc, payload);
      publishPayload("rfid", payload);
    }
    rfid.PICC_HaltA();
  }
  delay(10);
}
