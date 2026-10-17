// Browser Web Notifications and Dynamic Tab Title Hazard Alert Manager

class NotificationManager {
  private hasPermission: boolean = false;
  private blinkInterval: number | null = null;
  private originalTitle: string = 'ESP32 Gas Sentinel | Smart Gas Detection & Solenoid Mitigation';

  constructor() {
    if (typeof window !== 'undefined') {
      this.originalTitle = document.title || this.originalTitle;
      this.hasPermission = 'Notification' in window && Notification.permission === 'granted';
    }
  }

  public async requestPermission(): Promise<boolean> {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return false;
    }

    try {
      const permission = await Notification.requestPermission();
      this.hasPermission = permission === 'granted';
      return this.hasPermission;
    } catch {
      return false;
    }
  }

  public getPermissionStatus(): NotificationPermission | 'unsupported' {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return 'unsupported';
    }
    return Notification.permission;
  }

  public sendHazardNotification(title: string, body: string, isCritical: boolean = false) {
    if (!this.hasPermission || typeof window === 'undefined' || !('Notification' in window)) {
      return;
    }

    try {
      new Notification(title, {
        body,
        icon: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="%23f43f5e"><path d="M12 2c0 5-6 8-6 13a6 6 0 0 0 12 0c0-5-6-8-6-13z"/></svg>',
        tag: 'esp32-gas-alert',
        requireInteraction: isCritical,
      });
    } catch (e) {
      console.warn('Desktop notification dispatch failed:', e);
    }
  }

  public startBlinkingTitle(alertText: string) {
    if (this.blinkInterval !== null) return;
    let toggle = false;

    this.blinkInterval = window.setInterval(() => {
      document.title = toggle ? `🚨 [${alertText}]` : `⚠️ ${this.originalTitle}`;
      toggle = !toggle;
    }, 1000);
  }

  public stopBlinkingTitle() {
    if (this.blinkInterval !== null) {
      clearInterval(this.blinkInterval);
      this.blinkInterval = null;
      document.title = this.originalTitle;
    }
  }
}

export const notificationManager = new NotificationManager();
