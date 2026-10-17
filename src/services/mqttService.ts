import mqtt, { type MqttClient } from 'mqtt';

export interface Esp32TelemetryPayload {
  deviceId: string;
  timestamp: string;
  gasPpm: number;
  rateOfChange?: number;
  temperature: number;
  humidity: number;
  rsRoRatio: number;
  valveOpen: boolean;
  pressurePsi: number;
  rssiDbm: number;
  alarmActive: boolean;
}

export interface SolenoidCommandPayload {
  command: 'CUTOFF' | 'OPEN' | 'PING';
  authorizedBy: string;
  timestamp: string;
  pinVerified: boolean;
}

type TelemetryCallback = (data: Esp32TelemetryPayload) => void;
type ConnectionStatusCallback = (status: 'CONNECTED' | 'RECONNECTING' | 'OFFLINE' | 'ERROR') => void;

class MqttService {
  private client: MqttClient | null = null;
  private telemetrySubscribers: Set<TelemetryCallback> = new Set();
  private statusSubscribers: Set<ConnectionStatusCallback> = new Set();
  private isConnected: boolean = false;

  private brokerUrl: string =
    import.meta.env.VITE_MQTT_BROKER_URL || 'wss://broker.emqx.io:8084/mqtt';
  private telemetryTopic: string =
    import.meta.env.VITE_MQTT_TOPIC_TELEMETRY || 'esp32/gas/sentinel/telemetry';
  private commandTopic: string =
    import.meta.env.VITE_MQTT_TOPIC_COMMAND || 'esp32/gas/sentinel/solenoid/command';

  public connect(customBrokerUrl?: string) {
    if (this.client) {
      this.client.end(true);
    }

    const url = customBrokerUrl || this.brokerUrl;
    const clientId = `sentinel_${Math.random().toString(16).slice(2, 10)}`;

    try {
      this.client = mqtt.connect(url, {
        clientId,
        clean: true,
        connectTimeout: 5000,
        reconnectPeriod: 3000,
      });

      this.client.on('connect', () => {
        this.isConnected = true;
        this.notifyStatus('CONNECTED');
        this.client?.subscribe(this.telemetryTopic, { qos: 1 }, (err) => {
          if (err) {
            console.error('MQTT subscribe error:', err);
          }
        });
      });

      this.client.on('reconnect', () => {
        this.notifyStatus('RECONNECTING');
      });

      this.client.on('offline', () => {
        this.isConnected = false;
        this.notifyStatus('OFFLINE');
      });

      this.client.on('error', (err) => {
        console.warn('MQTT Connection Warning:', err.message);
        this.notifyStatus('ERROR');
      });

      this.client.on('message', (topic, payload) => {
        if (topic === this.telemetryTopic) {
          try {
            const parsed: Esp32TelemetryPayload = JSON.parse(payload.toString());
            this.notifyTelemetry(parsed);
          } catch (e) {
            console.error('Malformed MQTT telemetry JSON payload:', e);
          }
        }
      });
    } catch (e) {
      console.warn('Could not initialize MQTT connection:', e);
      this.notifyStatus('ERROR');
    }
  }

  public disconnect() {
    if (this.client) {
      this.client.end(true);
      this.client = null;
      this.isConnected = false;
      this.notifyStatus('OFFLINE');
    }
  }

  public publishSolenoidCommand(command: 'CUTOFF' | 'OPEN', authorizedBy: string = 'Console Operator') {
    if (!this.client || !this.isConnected) {
      console.info(`[MQTT Standby] Solenoid ${command} executed locally (Simulated Mode).`);
      return;
    }

    const payload: SolenoidCommandPayload = {
      command,
      authorizedBy,
      timestamp: new Date().toISOString(),
      pinVerified: true,
    };

    this.client.publish(this.commandTopic, JSON.stringify(payload), { qos: 1 });
  }

  public onTelemetry(cb: TelemetryCallback): () => void {
    this.telemetrySubscribers.add(cb);
    return () => this.telemetrySubscribers.delete(cb);
  }

  public onStatusChange(cb: ConnectionStatusCallback): () => void {
    this.statusSubscribers.add(cb);
    return () => this.statusSubscribers.delete(cb);
  }

  private notifyTelemetry(data: Esp32TelemetryPayload) {
    this.telemetrySubscribers.forEach((cb) => cb(data));
  }

  private notifyStatus(status: 'CONNECTED' | 'RECONNECTING' | 'OFFLINE' | 'ERROR') {
    this.statusSubscribers.forEach((cb) => cb(status));
  }

  public getIsConnected(): boolean {
    return this.isConnected;
  }
}

export const mqttService = new MqttService();
