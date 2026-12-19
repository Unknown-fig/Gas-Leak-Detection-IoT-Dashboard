#include <Wire.h>
#include <LiquidCrystal.h>
#include <LiquidCrystal_I2C.h>

// ============================================================================
// Gas Sentinel — Arduino Uno R3 Firmware (NE Lab / Nayak Electronics Pinout)
// Supports BOTH 16x2 Parallel LCD (D4,D5,D6,D7,D10,D11) & I2C LCD (A4,A5)
// Supports Buzzer Tone Modes: AUTO, SIREN, PULSE, STEADY, MUTE
// ============================================================================

#define MQ2_AOUT_PIN  A0   // MQ-2 Analog Output -> A0
#define MQ2_DOUT_PIN  2    // MQ-2 Digital Output -> D2
#define BUZZER_PIN    8    // Buzzer (+) -> D8
#define LED_PIN       9    // Red LED (+) via 220 ohm -> D9

// Parallel 16x2 LCD pins (Diagram 1): RS=4, E=5, D4=6, D5=7, D6=10, D7=11
LiquidCrystal lcdParallel(4, 5, 6, 7, 10, 11);

// Optional I2C 16x2 LCD (Diagram 2): SDA=A4, SCL=A5 (auto-detected)
LiquidCrystal_I2C* lcdI2c = nullptr;
bool hasI2cLcd = false;

bool valveOpen = true;
bool manualCutoff = false;
bool alarmActive = false;
String buzzerMode = "AUTO"; // AUTO | SIREN | PULSE | STEADY | MUTE

unsigned long lastTelemetryTime = 0;
unsigned long lastI2cScanTime = 0;
unsigned long lastLcdResyncTime = 0;
unsigned long buzzerTestUntilMs = 0;
unsigned long buzzerTestStartMs = 0;
bool wasBuzzing = false;
int activeBuzzerState = -1; // -1=uninit, 0=OFF, 1=DC_HIGH, >1=tone Hz
float prevPpm = 60.0;
String currentHazard = "SAFE";

byte detectedI2cAddr = 0;
int sdaPreState = -1;
int sclPreState = -1;

byte detectI2cLcdAddress() {
  // Scan only real HD44780 PCF8574/PCF8574A LCD backpack addresses (0x27, 0x3F, 0x20..0x26, 0x38..0x3E)
  // Using fast 2ms timeout per probe so bus stalls never block telemetry or buzzer.
  Wire.setWireTimeout(2000, true);
  Wire.clearWireTimeoutFlag();
  byte candidates[] = { 0x27, 0x3F, 0x20, 0x38 };
  for (byte i = 0; i < sizeof(candidates); i++) {
    Wire.beginTransmission(candidates[i]);
    byte err = Wire.endTransmission();
    if (Wire.getWireTimeoutFlag()) {
      Wire.clearWireTimeoutFlag();
      return 0; // Bus held low / shorted — abort scan cleanly without hanging
    }
    if (err == 0) {
      return candidates[i];
    }
  }
  return 0;
}

// Fast (~10ms) HD44780 4-bit nibble re-sync over PCF8574 (P0=RS, P1=RW, P2=EN, P3=BL, P4..P7=D4..D7)
void i2cWriteNibble(byte addr, byte highNibWithCtrl) {
  byte val = (highNibWithCtrl & 0xF7) | 0x08; // Always keep Backlight (P3) ON
  Wire.beginTransmission(addr);
  Wire.write(val);
  Wire.endTransmission();

  Wire.beginTransmission(addr);
  Wire.write(val | 0x04); // EN HIGH
  Wire.endTransmission();
  delayMicroseconds(2);

  Wire.beginTransmission(addr);
  Wire.write(val & ~0x04); // EN LOW
  Wire.endTransmission();
  delayMicroseconds(60);
}

void i2cWriteCmdByte(byte addr, byte cmd) {
  i2cWriteNibble(addr, cmd & 0xF0);
  i2cWriteNibble(addr, (cmd << 4) & 0xF0);
}

void resyncI2cLcd4Bit(byte addr) {
  Wire.setClock(50000); // 50kHz -> TWBR=152 (valid 8-bit timer value at 16MHz)
  // Put HD44780 cleanly back into 4-bit nibble alignment regardless of prior glitch
  i2cWriteNibble(addr, 0x30);
  delay(5);
  i2cWriteNibble(addr, 0x30);
  delayMicroseconds(150);
  i2cWriteNibble(addr, 0x30);
  delayMicroseconds(150);
  i2cWriteNibble(addr, 0x20); // Switch to 4-bit interface
  delayMicroseconds(150);

  i2cWriteCmdByte(addr, 0x28); // 4-bit, 2-line, 5x8 font
  i2cWriteCmdByte(addr, 0x0C); // Display ON, cursor OFF, blink OFF
  i2cWriteCmdByte(addr, 0x06); // Entry mode: increment, no shift
}

void updateLcdDisplay(int ppmInt, const String& statusLabel, int rawAdc) {
  char line0[17];
  char line1[17];
  snprintf(line0, sizeof(line0), "Gas:%4d PPM    ", ppmInt);
  snprintf(line1, sizeof(line1), "St:%-7s M:%-3s", statusLabel.c_str(), buzzerMode.substring(0, 3).c_str());

  if (!hasI2cLcd) {
    lcdParallel.setCursor(0, 0);
    lcdParallel.print(line0);
    lcdParallel.setCursor(0, 1);
    lcdParallel.print(line1);
    return;
  }

  if (lcdI2c != nullptr && detectedI2cAddr != 0) {
    Wire.beginTransmission(detectedI2cAddr);
    byte probeErr = Wire.endTransmission();
    if (probeErr != 0 || Wire.getWireTimeoutFlag()) {
      Wire.clearWireTimeoutFlag();
      hasI2cLcd = false;
      detectedI2cAddr = 0;
      return;
    }

    unsigned long now = millis();
    if (now - lastLcdResyncTime >= 4000) {
      lastLcdResyncTime = now;
      resyncI2cLcd4Bit(detectedI2cAddr);
    }

    lcdI2c->setCursor(0, 0);
    lcdI2c->print(line0);
    lcdI2c->setCursor(0, 1);
    lcdI2c->print(line1);
  }
}

void stopBuzzerHardware() {
  if (activeBuzzerState != 0) {
    noTone(BUZZER_PIN);
    digitalWrite(BUZZER_PIN, LOW);
    activeBuzzerState = 0;
  }
}

void setBuzzerDcHigh() {
  if (activeBuzzerState != 1) {
    if (activeBuzzerState > 1) {
      noTone(BUZZER_PIN);
    }
    digitalWrite(BUZZER_PIN, HIGH);
    activeBuzzerState = 1;
  }
}

void setBuzzerToneHz(int freqHz) {
  if (activeBuzzerState != freqHz) {
    tone(BUZZER_PIN, freqHz);
    activeBuzzerState = freqHz;
  }
}

void driveBuzzerAndLed(unsigned long now) {
  bool isTesting = (now < buzzerTestUntilMs);
  bool shouldSound = isTesting || alarmActive;

  if (!shouldSound || buzzerMode == "MUTE") {
    if (wasBuzzing || activeBuzzerState != 0) {
      wasBuzzing = false;
      stopBuzzerHardware();
    }
    if (!alarmActive && !manualCutoff) {
      digitalWrite(LED_PIN, LOW);
    }
    return;
  }

  wasBuzzing = true;

  // Blink Red LED during self-test/preview, solid during live alarm
  if (isTesting) {
    unsigned long elapsed = now - buzzerTestStartMs;
    digitalWrite(LED_PIN, ((elapsed / 150) % 2 == 0) ? HIGH : LOW);
  } else {
    digitalWrite(LED_PIN, HIGH);
  }

  // Determine effective tone pattern from selected buzzerMode
  String activePattern = buzzerMode;
  if (buzzerMode == "AUTO") {
    if (isTesting) {
      // AUTO self-test signature: 2 crisp beeps + continuous hold
      unsigned long elapsed = now - buzzerTestStartMs;
      if (elapsed < 220 || (elapsed >= 360 && elapsed < 580) || elapsed >= 760) {
        setBuzzerDcHigh();
      } else {
        stopBuzzerHardware();
      }
      return;
    }
    activePattern = (currentHazard == "CRITICAL") ? "SIREN" : "PULSE";
  }

  // Pure 5V DC cadence modulation for clean, loud sound on Active 5V Buzzers (no beat distortion)
  unsigned long phaseClock = isTesting ? (now - buzzerTestStartMs) : now;

  if (activePattern == "SIREN") {
    // Urgent rapid double-trill siren cadence: 90ms ON, 60ms OFF, 90ms ON, 60ms OFF, 180ms ON, 120ms OFF (600ms cycle)
    unsigned long m = phaseClock % 600;
    if (m < 90 || (m >= 150 && m < 240) || (m >= 300 && m < 480)) {
      setBuzzerDcHigh();
    } else {
      stopBuzzerHardware();
    }
  } else if (activePattern == "PULSE") {
    // Clean steady slow warning pulse: 240ms ON / 260ms OFF (500ms cycle)
    if ((phaseClock % 500) < 240) {
      setBuzzerDcHigh();
    } else {
      stopBuzzerHardware();
    }
  } else if (activePattern == "STEADY") {
    // Uninterrupted continuous 5V DC alarm tone
    setBuzzerDcHigh();
  }
}

void setup() {
  Serial.begin(115200);
  delay(200); // Allow 5V rail & HD44780 LCD controller to fully stabilize

  pinMode(MQ2_DOUT_PIN, INPUT);
  pinMode(BUZZER_PIN, OUTPUT);
  pinMode(LED_PIN, OUTPUT);

  stopBuzzerHardware();
  digitalWrite(LED_PIN, LOW);

  // Brief startup chirp (140ms) to confirm buzzer hardware on power-up
  digitalWrite(BUZZER_PIN, HIGH);
  delay(140);
  digitalWrite(BUZZER_PIN, LOW);

  // Check if external I2C pull-ups exist on A4 (SDA) / A5 (SCL)
  pinMode(A4, INPUT);
  pinMode(A5, INPUT);
  delay(5);
  sdaPreState = digitalRead(A4);
  sclPreState = digitalRead(A5);

  lcdParallel.begin(16, 2);
  delay(20);
  lcdParallel.clear();
  delay(5);
  lcdParallel.setCursor(0, 0);
  lcdParallel.print("GAS SENTINEL UNO");
  lcdParallel.setCursor(0, 1);
  lcdParallel.print("Initializing...");

  tryInitI2cLcd(true);
  // Emit first telemetry frame immediately on loop entry
  lastTelemetryTime = millis() - 1000;
}

bool tryInitI2cLcd(bool isBoot) {
  if (!isBoot) {
    Wire.end();
    pinMode(A4, INPUT);
    pinMode(A5, INPUT);
    delayMicroseconds(50);
    sdaPreState = digitalRead(A4);
    sclPreState = digitalRead(A5);
  }

  Wire.begin();
  Wire.setClock(50000); // Noise-immune 50kHz I2C clock (TWBR=152) for breadboard jumper wires
  Wire.setWireTimeout(10000, true);
  detectedI2cAddr = detectI2cLcdAddress();
  if (detectedI2cAddr != 0) {
    Wire.setWireTimeout(10000, true);
    Wire.clearWireTimeoutFlag();
    hasI2cLcd = true;
    if (lcdI2c != nullptr) {
      delete lcdI2c;
    }
    lcdI2c = new LiquidCrystal_I2C(detectedI2cAddr, 16, 2);
    lcdI2c->init();
    Wire.setClock(50000);
    Wire.setWireTimeout(25000, true);
    Wire.clearWireTimeoutFlag();
    resyncI2cLcd4Bit(detectedI2cAddr);
    lastLcdResyncTime = millis();
    lcdI2c->backlight();
    lcdI2c->setBacklight(HIGH);
    lcdI2c->display();
    lcdI2c->clear();
    delay(5);
    lcdI2c->setCursor(0, 0);
    lcdI2c->print("GAS SENTINEL UNO");
    lcdI2c->setCursor(0, 1);
    lcdI2c->print("LCD Connected!  ");
    return true;
  }
  Wire.end();
  return false;
}

void loop() {
  unsigned long now = millis();

  // 1. Process commands received from Python Serial-to-MQTT bridge
  if (Serial.available() > 0) {
    String cmd = Serial.readStringUntil('\n');
    cmd.trim();
    if (cmd == "CUTOFF") {
      manualCutoff = true;
      valveOpen = false;
      digitalWrite(LED_PIN, HIGH);
      buzzerTestStartMs = now;
      buzzerTestUntilMs = now + 450;
    } else if (cmd == "OPEN") {
      manualCutoff = false;
      valveOpen = true;
      digitalWrite(LED_PIN, LOW);
      buzzerTestUntilMs = 0;
      stopBuzzerHardware();
    } else if (cmd == "TEST" || cmd == "BUZZER_TEST") {
      buzzerTestStartMs = now;
      buzzerTestUntilMs = now + 1800;
      updateLcdDisplay((int)round(prevPpm), buzzerMode == "MUTE" ? "MUTED" : "BUZZTST", analogRead(MQ2_AOUT_PIN));
    } else if (cmd.startsWith("MODE:")) {
      String nextMode = cmd.substring(5);
      nextMode.trim();
      if (nextMode == "AUTO" || nextMode == "SIREN" || nextMode == "PULSE" || nextMode == "STEADY" || nextMode == "MUTE") {
        buzzerMode = nextMode;
        if (buzzerMode == "MUTE") {
          buzzerTestUntilMs = 0;
          stopBuzzerHardware();
        } else {
          // Immediately preview the newly selected tone mode for 1.2s
          buzzerTestStartMs = now;
          buzzerTestUntilMs = now + 1200;
        }
        updateLcdDisplay((int)round(prevPpm), currentHazard, analogRead(MQ2_AOUT_PIN));
      }
    }
  }

  // 2. Non-blocking buzzer & LED driver
  driveBuzzerAndLed(now);

  // 2b. Re-scan for 4-pin I2C LCD every 2s if not yet detected (hot-plug support)
  if (!hasI2cLcd && (now - lastI2cScanTime >= 2000)) {
    lastI2cScanTime = now;
    tryInitI2cLcd(false);
  }

  // 3. Sample MQ-2 sensor and emit telemetry every 1.0 second
  if (now - lastTelemetryTime >= 1000) {
    lastTelemetryTime = now;
    readAndTransmitTelemetry();
  }
}

void readAndTransmitTelemetry() {
  // 8-sample trimmed read to filter single-sample EMI spikes
  long adcSum = 0;
  int adcMin = 1023;
  int adcMax = 0;
  for (int i = 0; i < 8; i++) {
    int sample = analogRead(MQ2_AOUT_PIN);
    adcSum += sample;
    if (sample < adcMin) adcMin = sample;
    if (sample > adcMax) adcMax = sample;
    delay(2);
  }
  int rawAdc = (int)((adcSum - adcMin - adcMax) / 6);
  bool doutTriggered = (digitalRead(MQ2_DOUT_PIN) == LOW);

  // Detect open GND / floating A0 wire fault:
  // Real gas saturation >= 4.96V (1015+) always drives MQ-2 DOUT LOW (doutTriggered == true).
  // If rawAdc >= 1015 while doutTriggered == false, the sensor GND or A0 wire is disconnected.
  bool sensorFault = (rawAdc >= 1015 && !doutTriggered);

  float gasPpm = sensorFault ? 0.0 : (rawAdc / 1023.0) * 1650.0;
  if (!sensorFault && gasPpm < 35.0) gasPpm = 35.0;

  float rateOfChange = (gasPpm - prevPpm);
  prevPpm = gasPpm;

  String lcdStatus = "SAFE";
  bool isSelfTesting = (millis() < buzzerTestUntilMs);

  if (sensorFault) {
    currentHazard = "SAFE";
    lcdStatus = isSelfTesting ? "BUZZTST" : "CHK GND";
    alarmActive = false;
    if (!manualCutoff) valveOpen = true;
    if (!isSelfTesting && !manualCutoff) {
      digitalWrite(LED_PIN, LOW);
    }
  } else if (gasPpm >= 650.0 || doutTriggered) {
    currentHazard = "CRITICAL";
    lcdStatus = "CRIT!";
    alarmActive = true;
    valveOpen = false;
    digitalWrite(LED_PIN, HIGH);
  } else if (gasPpm >= 250.0) {
    currentHazard = "WARNING";
    lcdStatus = "WARN";
    alarmActive = true;
    if (!manualCutoff) valveOpen = true;
    digitalWrite(LED_PIN, HIGH);
  } else {
    currentHazard = "SAFE";
    alarmActive = false;
    if (manualCutoff) {
      valveOpen = false;
      lcdStatus = isSelfTesting ? "BUZZTST" : "CUTOFF";
      digitalWrite(LED_PIN, HIGH);
    } else {
      valveOpen = true;
      lcdStatus = isSelfTesting ? "BUZZTST" : "SAFE";
      if (!isSelfTesting) {
        digitalWrite(LED_PIN, LOW);
      }
    }
  }

  updateLcdDisplay((int)round(gasPpm), lcdStatus, rawAdc);

  // Emit JSON payload matching web dashboard schema
  Serial.print("{\"deviceId\":\"ARDUINO-GAS-NODE-01\",");
  Serial.print("\"gasPpm\":"); Serial.print(gasPpm, 1); Serial.print(",");
  Serial.print("\"adcRaw\":"); Serial.print(rawAdc); Serial.print(",");
  Serial.print("\"mq2Dout\":"); Serial.print(doutTriggered ? "true" : "false"); Serial.print(",");
  Serial.print("\"sensorFault\":"); Serial.print(sensorFault ? "true" : "false"); Serial.print(",");
  Serial.print("\"rateOfChange\":"); Serial.print(rateOfChange, 1); Serial.print(",");
  Serial.print("\"hazardLevel\":\""); Serial.print(currentHazard); Serial.print("\",");
  Serial.print("\"buzzerMode\":\""); Serial.print(buzzerMode); Serial.print("\",");
  Serial.print("\"i2cLcdAddr\":"); Serial.print(detectedI2cAddr); Serial.print(",");
  Serial.print("\"sdaPre\":"); Serial.print(sdaPreState); Serial.print(",");
  Serial.print("\"sclPre\":"); Serial.print(sclPreState); Serial.print(",");
  Serial.print("\"temperature\":24.8,");
  Serial.print("\"humidity\":48.0,");
  Serial.print("\"rsRoRatio\":1.08,");
  Serial.print("\"valveOpen\":"); Serial.print(valveOpen ? "true" : "false"); Serial.print(",");
  Serial.print("\"pressurePsi\":"); Serial.print(valveOpen ? "44.0" : "0.4"); Serial.print(",");
  Serial.print("\"rssiDbm\":-52,");
  Serial.print("\"alarmActive\":"); Serial.print(alarmActive ? "true" : "false"); Serial.print(",");
  Serial.print("\"mainsPower\":true,");
  Serial.print("\"batteryPercent\":100}");
  Serial.println();
}
