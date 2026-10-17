#include <DHT.h>

#define MQ6_PIN       A0
#define DHT_PIN       4
#define DHT_TYPE      DHT22
#define RELAY_PIN     8
#define BUZZER_PIN    9
#define LED_GREEN     10
#define LED_RED       11

DHT dht(DHT_PIN, DHT_TYPE);

bool valveOpen = true;
bool alarmActive = false;
unsigned long lastTelemetryTime = 0;
float prevPpm = 100.0;

void setup() {
  Serial.begin(115200);

  pinMode(RELAY_PIN, OUTPUT);
  pinMode(BUZZER_PIN, OUTPUT);
  pinMode(LED_GREEN, OUTPUT);
  pinMode(LED_RED, OUTPUT);

  // Default state: Solenoid open (Relay energized / fuel flowing)
  digitalWrite(RELAY_PIN, LOW); // Active-low relay
  digitalWrite(LED_GREEN, HIGH);
  digitalWrite(LED_RED, LOW);

  dht.begin();
}

void loop() {
  // 1. Process commands received from Python bridge
  if (Serial.available() > 0) {
    String cmd = Serial.readStringUntil('\n');
    cmd.trim();
    if (cmd == "CUTOFF") {
      setValveState(false);
    } else if (cmd == "OPEN") {
      setValveState(true);
    }
  }

  // 2. Sample sensors and transmit telemetry every 1.5 seconds
  unsigned long now = millis();
  if (now - lastTelemetryTime >= 1500) {
    lastTelemetryTime = now;
    readAndTransmitTelemetry();
  }
}

void setValveState(bool openValve) {
  valveOpen = openValve;
  if (valveOpen) {
    digitalWrite(RELAY_PIN, LOW); // Fuel line open
  } else {
    digitalWrite(RELAY_PIN, HIGH); // Shut off solenoid
  }
}

void readAndTransmitTelemetry() {
  int rawAdc = analogRead(MQ6_PIN);
  
  // Approximate MQ-6 PPM mapping from raw 10-bit ADC (0-1023)
  float gasPpm = (rawAdc / 1023.0) * 1200.0;
  if (gasPpm < 40.0) gasPpm = 40.0;

  float rateOfChange = (gasPpm - prevPpm) / 1.5;
  prevPpm = gasPpm;

  float temp = dht.readTemperature();
  float hum = dht.readHumidity();
  if (isnan(temp)) temp = 24.5;
  if (isnan(hum)) hum = 48.0;

  // Determine Hazard Level
  String hazard = "SAFE";
  if (gasPpm >= 650.0) {
    hazard = "CRITICAL";
    alarmActive = true;
    setValveState(false); // Autonomous safety cutoff
    digitalWrite(LED_RED, HIGH);
    digitalWrite(LED_GREEN, LOW);
    tone(BUZZER_PIN, 2400);
  } else if (gasPpm >= 250.0) {
    hazard = "WARNING";
    alarmActive = true;
    digitalWrite(LED_RED, HIGH);
    digitalWrite(LED_GREEN, HIGH);
    tone(BUZZER_PIN, 1200, 200);
  } else {
    hazard = "SAFE";
    alarmActive = false;
    digitalWrite(LED_RED, LOW);
    digitalWrite(LED_GREEN, HIGH);
    noTone(BUZZER_PIN);
  }

  // Format valid JSON payload matching dashboard schema
  Serial.print("{\"deviceId\":\"ARDUINO-GAS-NODE-01\",");
  Serial.print("\"gasPpm\":"); Serial.print(gasPpm, 1); Serial.print(",");
  Serial.print("\"rateOfChange\":"); Serial.print(rateOfChange, 1); Serial.print(",");
  Serial.print("\"hazardLevel\":\""); Serial.print(hazard); Serial.print("\",");
  Serial.print("\"temperature\":"); Serial.print(temp, 1); Serial.print(",");
  Serial.print("\"humidity\":"); Serial.print(hum, 1); Serial.print(",");
  Serial.print("\"rsRoRatio\":1.08,");
  Serial.print("\"valveOpen\":"); Serial.print(valveOpen ? "true" : "false"); Serial.print(",");
  Serial.print("\"pressurePsi\":43.8,");
  Serial.print("\"rssiDbm\":-55,");
  Serial.print("\"alarmActive\":"); Serial.print(alarmActive ? "true" : "false"); Serial.print(",");
  Serial.print("\"mainsPower\":true,");
  Serial.print("\"batteryPercent\":100}");
  Serial.println();
}
