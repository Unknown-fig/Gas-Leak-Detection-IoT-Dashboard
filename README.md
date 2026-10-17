# ESP32 Gas Sentinel | Smart Gas Detection & Solenoid Mitigation IoT Dashboard

> **Production-grade industrial safety dashboard for real-time hydrocarbon gas leakage detection, ambient telemetry analytics, and autonomous 120ms solenoid valve interlock mitigation powered by ESP32.**

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![React](https://img.shields.io/badge/React-19.2-blue?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-6.0-blue?logo=typescript)
![TailwindCSS](https://img.shields.io/badge/Tailwind-3.4-38bdf8?logo=tailwindcss)
![Vite](https://img.shields.io/badge/Vite-8.3-646cff?logo=vite)
![MQTT](https://img.shields.io/badge/MQTT-v5%20TLS-orange?logo=eclipsemosquitto)

---

## 1. System Architecture

The system consists of an **ESP32-S3 IoT microcontroller node**, dual sensor arrays (hydrocarbon gas and ambient climate), an electromechanical **12V DC solenoid shutoff valve**, and a high-density **React/TypeScript Web Dashboard** connected via MQTT over WebSockets (WSS).

```mermaid
graph TD
    subgraph Sensing & Actuation Layer
        MQ6[MQ-6 / MQ-2 Hydrocarbon Gas Sensor] -->|Analog Voltage ADC1| ESP32[ESP32-S3 Microcontroller]
        DHT22[DHT22 Digital Sensor] -->|Single-Wire Bus GPIO4| ESP32
        ESP32 -->|GPIO18 Optocoupled Relay Trigger| Solenoid[12V DC Normally Closed Solenoid Valve]
        ESP32 -->|GPIO19 Active Piezo Buzzer| Siren[Audible Alarm Siren]
        ESP32 -->|GPIO21/22 Status LEDs| LEDs[Visual Beacon LEDs]
    end

    subgraph Connectivity & Transport Layer
        ESP32 -->|TLS 8883 / WSS JSON Packets| Broker[EMQX / Mosquitto MQTT Broker]
        Broker -->|WebSocket Topic: esp32/gas/sentinel/telemetry| Dashboard[React IoT Safety Console]
        Dashboard -->|Publish: esp32/gas/sentinel/solenoid/command| Broker
        Broker -->|Actuation Command Payload| ESP32
    end

    subgraph Monitoring & Mitigation Console
        Dashboard --> Gauge[Dynamic SVG Radial Arc Gauge]
        Dashboard --> Interlock[Solenoid Actuator Interlock Card]
        Dashboard --> Chart[Dual-Axis Telemetry Trend Graph]
        Dashboard --> Audit[Incident Audit Log & CSV Export]
        Dashboard --> Sim[Built-in Hardware Simulator Test Rig]
    end
```

---

## 2. Hardware Pinout & Wiring Specifications

| Component / Subsystem | Pin Label / Interface | ESP32-S3 GPIO | Operating Voltage | Function & Signal Description |
| :--- | :--- | :--- | :--- | :--- |
| **MQ-6 Gas Sensor** | `AOUT` (Analog Out) | `GPIO 34` (ADC1_CH6) | 5.0V VCC / 3.3V Logic | Calibrated analog voltage representing hydrocarbon concentration (0–2000 PPM). |
| **MQ-6 Heating Element** | `VCC / GND` | Dedicated 5V 1A Rail | 5.0V DC | Pre-heat element maintaining $SnO_2$ layer at ~350°C. |
| **DHT22 Sensor** | `DATA` (Digital Pin) | `GPIO 4` | 3.3V / 5.0V DC | Ambient Temperature (°C) & Relative Humidity (%) with drift compensation. |
| **Solenoid Relay Module** | `IN1` (Optocoupler Trigger) | `GPIO 18` | 12V DC Coil / 3.3V Logic | Drives 12V 1.5A solenoid cutoff valve. Active LOW trigger. Cutoff trip latency: ~120 ms. |
| **Emergency Piezo Buzzer** | `PWM / Signal` | `GPIO 19` | 3.3V / 5.0V DC | Hardware audible acoustic siren on Critical alarm. |
| **Green Status LED** | `Anode` | `GPIO 21` | 3.3V DC | Heartbeat & Normal Air Quality (< 250 PPM). |
| **Red Hazard LED** | `Anode` | `GPIO 22` | 3.3V DC | Fast strobe on Gas Leak (> 650 PPM). |
| **Pressure Transducer** | `SIG` | `GPIO 35` (ADC1_CH7) | 5.0V DC | Manifold pressure line monitoring (0–100 PSI range, ~44 PSI nominal). |

---

## 3. Network & Telemetry Protocol

### MQTT Topic Hierarchy

| Topic | Direction | QoS | Description |
| :--- | :--- | :--- | :--- |
| `esp32/gas/sentinel/telemetry` | ESP32 $\to$ Dashboard | 1 | Real-time sensor telemetry broadcast every 2.0s or immediately on state transitions. |
| `esp32/gas/sentinel/solenoid/command` | Dashboard $\to$ ESP32 | 1 | Authorized solenoid actuator override commands (`CUTOFF` / `OPEN`). |
| `esp32/gas/sentinel/heartbeat` | ESP32 $\to$ Dashboard | 0 | 1.0s Liveness ping containing RSSI and power rails. |

### Telemetry JSON Payload Schema (`esp32/gas/sentinel/telemetry`)

```json
{
  "deviceId": "ESP32-GAS-NODE-01",
  "timestamp": "2026-10-12T13:30:00.000Z",
  "gasPpm": 124,
  "rateOfChange": 2.4,
  "hazardLevel": "SAFE",
  "temperature": 24.6,
  "humidity": 49.2,
  "rsRoRatio": 1.14,
  "valveOpen": true,
  "pressurePsi": 44.2,
  "rssiDbm": -64,
  "alarmActive": false,
  "mainsPower": true,
  "batteryPercent": 98
}
```

### Solenoid Command JSON Payload Schema (`esp32/gas/sentinel/solenoid/command`)

```json
{
  "command": "CUTOFF",
  "authorizedBy": "Authorized Operator (PIN Validated)",
  "timestamp": "2026-10-12T13:31:12.450Z",
  "pinVerified": true
}
```

---

## 4. 3-Tier Safety Mitigation Matrix

| Hazard Band | PPM Range | Visual State Theme | Solenoid Valve Action | Exhaust HVAC Fan | Acoustic Warning |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **SAFE** | `0 – 249 PPM` | Emerald (`#10b981`) | **OPEN** (Continuous fuel supply) | Standby (0%) | Muted / Inactive |
| **WARNING** | `250 – 649 PPM` | Amber (`#f59e0b`) | **OPEN** (Armed for rapid cutoff) | Active (65% Speed) | Intermittent advisory chirps |
| **CRITICAL** | `≥ 650 PPM` | Rose/Crimson Strobe (`#f43f5e`) | **CLOSED** (Autonomous 120ms cutoff) | Emergency (100% Speed) | Continuous strobing warble siren |

### 2-Step PIN Authorization
To prevent accidental supply disruption or hazardous re-opening when flammable gas is present:
- Manual closure or reset requires a 4-digit Authorization PIN (Default: **`1234`**).
- If PPM $\ge 650$, the system physically disallows re-opening until the gas dissipates below safe thresholds.

---

## 5. Local Setup & Environment

### Prerequisites
- Node.js `v20.0.0` or higher
- npm `v10.0.0` or higher

### Installation & Execution

```bash
# 1. Clone repository & install dependencies
git clone https://github.com/your-org/gas-leak-detection-and-iot-dashboard.git
cd "gas-leak-detection-and-iot-dashboard"
npm install

# 2. Configure environment variables
cp .env.example .env

# 3. Start local development server
npm run dev

# 4. Compile production build and verify TypeScript
npm run build
```

Once running, access the dashboard at:
👉 **`http://localhost:5173/`**

---

## 6. Arduino Uno R3 Two-Way Serial-to-MQTT Bridge

In addition to native ESP32 Wi-Fi firmware, the dashboard fully supports the **Arduino Uno R3** through a high-speed **USB Serial-to-MQTT Bridge** running on your computer. The Uno reads physical 5V analog/digital sensor signals and streams JSON telemetry over USB serial at 115200 baud, while the local Python bridge relays packets to the public EMQX MQTT broker.

### Hardware Pin Mapping (Arduino Uno R3)

The Uno R3 operates natively at **5V DC**, which matches the MQ-6 sensor's operating voltage directly.

| Component | Component Pin | Arduino Uno R3 Pin | Function |
| :--- | :--- | :--- | :--- |
| **MQ-6 Gas Sensor** | `AOUT` (Analog Signal) | **`A0`** | Reads gas analog voltage (0–1023 10-bit ADC). |
| **MQ-6 Power** | `VCC` & `GND` | **`5V`** & **`GND`** | Sensor heating element and sensor rail. |
| **DHT22 Climate Sensor** | `DATA` | **`Pin 4`** | Single-wire digital temperature & humidity. |
| **Solenoid Relay Module** | `IN1` (Opto Trigger) | **`Pin 8`** | Drives relay coil (Active LOW trigger). |
| **Piezo Alarm Buzzer** | `Positive (+)` | **`Pin 9`** | Acoustic alarm on Warning/Critical levels. |
| **Green Status LED** | `Anode (+)` via 220Ω | **`Pin 10`** | Normal Air Quality beacon (< 250 PPM). |
| **Red Hazard LED** | `Anode (+)` via 220Ω | **`Pin 11`** | Emergency strobe indicator ($\ge$ 650 PPM). |

### Quick Start Guide

1. **Flash Firmware to Arduino Uno:**
   Open [`arduino/gas_sentinel_uno/gas_sentinel_uno.ino`](file:///c:/Users/utsab/OneDrive/Desktop/Gas%20Leak%20Detection%20And%20IoT%20Dashboard/arduino/gas_sentinel_uno/gas_sentinel_uno.ino) in the Arduino IDE, install the Adafruit DHT library if DHT22 is connected, select your board & COM Port, and click **Upload**.

2. **Run the PC Serial-to-MQTT Bridge:**
   Install Python dependencies and launch [`bridge.py`](file:///c:/Users/utsab/OneDrive/Desktop/Gas%20Leak%20Detection%20And%20IoT%20Dashboard/bridge.py):
   ```bash
   pip install -r requirements.txt
   python bridge.py
   ```
   The bridge automatically detects your Arduino's COM port, connects to `broker.emqx.io:1883`, forwards telemetry to `esp32/gas/sentinel/telemetry`, and listens for dashboard valve commands (`CUTOFF` / `OPEN`) on `esp32/gas/sentinel/solenoid/command`.

3. **Live Web Dashboard Control:**
   Start or open the web dashboard (`npm run dev`). When `bridge.py` streams live data, the dashboard automatically picks up the physical node telemetry (`ARDUINO-GAS-NODE-01`), and pressing the **Cutoff** or **Reset** buttons will immediately click the Arduino's physical relay.

---

## 7. Built-in Hardware Simulator / Test Rig

The dashboard includes a full **Hardware Simulator / Test Rig** enabling complete evaluation without physical ESP32 or Arduino hardware attached:
- **PPM Slider (0–2000 PPM):** Drag in real-time to watch gauges, rate of change, and auto-cutoff engage.
- **Quick Presets:**
  - `Normal Ambient Air (85 PPM)`
  - `Boiling Alcohol Vapor (360 PPM)`
  - `Massive Pinhole Leak (1150 PPM)`
  - `Catastrophic Line Rupture (1820 PPM)`
- **Live MQTT Stream Toggle:** Simulates realistic continuous Brownian sensor drift every 2 seconds.
- **Ambient Overrides:** Test temperature drift and humidity drift compensation.
- **Audit Export:** Click **"Download CSV"** in the Audit Log to export standard compliance records.

---

## 8. License

Distributed under the MIT License. See `LICENSE` for details.

