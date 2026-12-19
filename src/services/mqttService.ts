import mqtt, { type MqttClient } from 'mqtt';
import type { BuzzerToneMode } from '@/types/iot';

export interface Esp32TelemetryPayload {
  deviceId: string;
  timestamp: string;
  gasPpm: number;
  adcRaw?: number;
  mq2Dout?: boolean;
  buzzerMode?: BuzzerToneMode;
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
  command: 'CUTOFF' | 'OPEN' | 'PING' | 'TEST' | `MODE:${BuzzerToneMode}`;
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

  private safelyDisposeClient(client: MqttClient) {
    client.removeAllListeners();
    // Keep a no-op error listener so late async timers (e.g. connack timeout) never throw Uncaught Error
    client.on('error', () => {});
    client.end(true);
  }

  public connect(customBrokerUrl?: string) {
    if (this.client) {
      const prevClient = this.client;
      this.client = null;
      this.isConnected = false;
      this.safelyDisposeClient(prevClient);
    }

    const url = customBrokerUrl || this.brokerUrl;
    const clientId = `sentinel_${Math.random().toString(16).slice(2, 10)}`;

    try {
      const client = mqtt.connect(url, {
        clientId,
        clean: true,
        keepalive: 10,
        connectTimeout: 10000,
        reconnectPeriod: 2000,
        resubscribe: true,
      });
      this.client = client;

      client.on('connect', () => {
        if (this.client !== client) return;
        this.isConnected = true;
        this.notifyStatus('CONNECTED');
        client.subscribe(this.telemetryTopic, { qos: 1 }, (err) => {
          if (err) {
            console.error('MQTT subscribe error:', err);
          }
        });
      });

      client.on('reconnect', () => {
        if (this.client !== client) return;
        this.notifyStatus('RECONNECTING');
      });

      client.on('close', () => {
        if (this.client !== client) return;
        this.isConnected = false;
        this.notifyStatus('RECONNECTING');
      });

      client.on('offline', () => {
        if (this.client !== client) return;
        this.isConnected = false;
        this.notifyStatus('OFFLINE');
      });

      client.on('error', (err) => {
        if (this.client !== client) return;
        console.warn('MQTT Connection Warning:', err.message);
        this.notifyStatus('ERROR');
      });

      client.on('message', (topic, payload) => {
        if (this.client !== client) return;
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
      const prevClient = this.client;
      this.client = null;
      this.isConnected = false;
      this.safelyDisposeClient(prevClient);
      this.notifyStatus('OFFLINE');
    }
  }

  public publishSolenoidCommand(
    command: 'CUTOFF' | 'OPEN' | 'TEST' | `MODE:${BuzzerToneMode}`,
    authorizedBy: string = 'Console Operator'
  ) {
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
