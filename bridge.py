import serial
import serial.tools.list_ports
import paho.mqtt.client as mqtt
import json
import time

MQTT_BROKER = "broker.emqx.io"
MQTT_PORT = 1883
TOPIC_TELEMETRY = "esp32/gas/sentinel/telemetry"
TOPIC_COMMAND = "esp32/gas/sentinel/solenoid/command"
BAUD_RATE = 115200

ser = None

def find_arduino_port():
    ports = list(serial.tools.list_ports.comports())
    for p in ports:
        desc = (p.description or "").lower()
        if "arduino" in desc or "ch340" in desc or "usb serial" in desc or "cp210" in desc:
            return p.device
    return None

def connect_serial():
    global ser
    while True:
        port_name = find_arduino_port()
        if port_name:
            try:
                print(f"[+] Connecting to Arduino on {port_name}...")
                s = serial.Serial(port_name, BAUD_RATE, timeout=1)
                time.sleep(2)  # Wait for Uno auto-reset
                ser = s
                print(f"[+] Serial link established on {port_name}.")
                return s
            except serial.SerialException as e:
                print(f"[-] Serial open failed on {port_name}: {e}. Retrying in 2s...")
        else:
            print("[-] Waiting for Arduino USB port...")
        time.sleep(2)

# Handle commands from the Web Dashboard
def on_connect(client, userdata, flags, rc, properties=None):
    print(f"[+] Connected to EMQX Broker! Result code: {rc}")
    client.subscribe(TOPIC_COMMAND)
    print(f"[+] Subscribed to command topic: {TOPIC_COMMAND}")

def on_message(client, userdata, msg):
    global ser
    try:
        payload = json.loads(msg.payload.decode("utf-8"))
        command = payload.get("command", "")
        print(f"[*] Dashboard sent command: {command}")

        if command in ["CUTOFF", "OPEN", "TEST", "BUZZER_TEST"] or command.startswith("MODE:"):
            if ser and ser.is_open:
                ser.write(f"{command}\n".encode("utf-8"))
                print(f"[>] Forwarded '{command}' to Arduino via Serial.")
            else:
                print("[-] Serial not ready; command skipped.")
    except Exception as e:
        print(f"[-] Failed to process command: {e}")

# Start MQTT Client
try:
    client = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2, client_id="arduino_uno_bridge_client")
except AttributeError:
    client = mqtt.Client(client_id="arduino_uno_bridge_client")

client.on_connect = on_connect
client.on_message = on_message
client.reconnect_delay_set(min_delay=1, max_delay=5)

client.connect(MQTT_BROKER, MQTT_PORT, 15)
client.loop_start()

print("[+] Bridge active. Streaming telemetry to dashboard...")

try:
    while True:
        if ser is None or not ser.is_open:
            connect_serial()

        try:
            if ser.in_waiting > 0:
                line = ser.readline().decode("utf-8", errors="replace").strip()
                if line.startswith("{") and line.endswith("}"):
                    try:
                        data = json.loads(line)
                        data["timestamp"] = time.strftime("%Y-%m-%dT%H:%M:%S.000Z", time.gmtime())
                        client.publish(TOPIC_TELEMETRY, json.dumps(data), qos=1)
                        print(f"[Telemetry] PPM: {data['gasPpm']} | Hazard: {data['hazardLevel']} | Valve: {data['valveOpen']}")
                    except json.JSONDecodeError:
                        pass
        except (serial.SerialException, OSError) as e:
            print(f"[!] Serial disconnected ({e}). Reconnecting...")
            try:
                if ser:
                    ser.close()
            except Exception:
                pass
            ser = None
            time.sleep(1.5)

        time.sleep(0.01)
except KeyboardInterrupt:
    print("\n[!] Stopping bridge...")
    client.loop_stop()
    if ser and ser.is_open:
        ser.close()
