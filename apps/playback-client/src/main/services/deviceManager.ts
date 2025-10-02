import Store from 'electron-store';
import { v4 as uuidv4 } from 'uuid';
import os from 'os';
import { Logger } from '../utils/logger';
import { ApiClient } from '../utils/apiClient';

export interface DeviceConfiguration {
  apiKey?: string;
  serverUrl?: string;
  deviceId?: string;
  resolution: {
    width: number;
    height: number;
  };
  orientation: 'landscape' | 'portrait';
  volume: number;
  brightness: number;
  autoStart: boolean;
  kioskMode: boolean;
  updateSchedule: {
    enabled: boolean;
    time: string;
    daysOfWeek: number[];
  };
  networkSettings: {
    wifiSSID?: string;
    proxyUrl?: string;
    dnsServers?: string[];
  };
}

export interface DeviceInfo {
  id: string;
  name: string;
  type: string;
  version: string;
  platform: string;
  arch: string;
  totalMemory: number;
  freeMemory: number;
  cpuModel: string;
  cpuCores: number;
  networkInterfaces: any[];
  uptime: number;
  lastSeen: Date;
}

export class DeviceManager {
  private store: Store;
  private logger: Logger;
  private apiClient: ApiClient;
  private heartbeatInterval?: NodeJS.Timeout;
  private telemetryInterval?: NodeJS.Timeout;

  constructor(store: Store, logger: Logger) {
    this.store = store;
    this.logger = logger;
    this.apiClient = new ApiClient(logger);
    
    // Initialize device if not exists
    this.initializeDevice();
  }

  private initializeDevice(): void {
    if (!this.store.get('device.id')) {
      const deviceId = uuidv4();
      const defaultConfig: DeviceConfiguration = {
        deviceId,
        resolution: {
          width: 1920,
          height: 1080,
        },
        orientation: 'landscape',
        volume: 80,
        brightness: 100,
        autoStart: true,
        kioskMode: true,
        updateSchedule: {
          enabled: true,
          time: '02:00',
          daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
        },
        networkSettings: {},
      };

      this.store.set('device.id', deviceId);
      this.store.set('device.config', defaultConfig);
      this.store.set('device.name', `SignEdge-${os.hostname()}`);
      
      this.logger.info(`Device initialized with ID: ${deviceId}`);
    }
  }

  public getConfiguration(): DeviceConfiguration {
    return this.store.get('device.config') as DeviceConfiguration;
  }

  public updateConfiguration(config: Partial<DeviceConfiguration>): void {
    const currentConfig = this.getConfiguration();
    const newConfig = { ...currentConfig, ...config };
    
    this.store.set('device.config', newConfig);
    this.logger.info('Device configuration updated');
    
    // Update API client if server URL or API key changed
    if (config.serverUrl || config.apiKey) {
      this.apiClient.updateConfig({
        baseURL: config.serverUrl,
        apiKey: config.apiKey,
      });
    }
  }

  public getDeviceInfo(): DeviceInfo {
    const deviceId = this.store.get('device.id') as string;
    const deviceName = this.store.get('device.name') as string;
    const networkInterfaces = os.networkInterfaces();
    
    return {
      id: deviceId,
      name: deviceName,
      type: this.getDeviceType(),
      version: process.env.npm_package_version || '1.0.0',
      platform: os.platform(),
      arch: os.arch(),
      totalMemory: os.totalmem(),
      freeMemory: os.freemem(),
      cpuModel: os.cpus()[0]?.model || 'Unknown',
      cpuCores: os.cpus().length,
      networkInterfaces,
      uptime: os.uptime(),
      lastSeen: new Date(),
    };
  }

  private getDeviceType(): string {
    const platform = os.platform();
    
    switch (platform) {
      case 'win32':
        return 'windows';
      case 'darwin':
        return 'macos';
      case 'linux':
        // Check if it's a Raspberry Pi
        try {
          const fs = require('fs');
          const cpuInfo = fs.readFileSync('/proc/cpuinfo', 'utf8');
          if (cpuInfo.includes('Raspberry Pi')) {
            return 'raspberry_pi';
          }
        } catch (error) {
          // Not a Raspberry Pi or can't read cpuinfo
        }
        return 'linux';
      default:
        return 'unknown';
    }
  }

  public async start(): Promise<void> {
    const config = this.getConfiguration();
    
    if (config.serverUrl && config.apiKey) {
      this.apiClient.updateConfig({
        baseURL: config.serverUrl,
        apiKey: config.apiKey,
      });
      
      // Start heartbeat
      this.startHeartbeat();
      
      // Start telemetry
      this.startTelemetry();
      
      // Register device with server
      await this.registerDevice();
    } else {
      this.logger.warn('Device not configured with server URL and API key');
    }
  }

  public stop(): void {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = undefined;
    }
    
    if (this.telemetryInterval) {
      clearInterval(this.telemetryInterval);
      this.telemetryInterval = undefined;
    }
  }

  private startHeartbeat(): void {
    // Send heartbeat every 30 seconds
    this.heartbeatInterval = setInterval(async () => {
      try {
        await this.sendHeartbeat();
      } catch (error) {
        this.logger.error('Heartbeat failed:', error);
      }
    }, 30000);
    
    // Send initial heartbeat
    this.sendHeartbeat().catch((error) => {
      this.logger.error('Initial heartbeat failed:', error);
    });
  }

  private startTelemetry(): void {
    // Send telemetry every 5 minutes
    this.telemetryInterval = setInterval(async () => {
      try {
        await this.sendTelemetry();
      } catch (error) {
        this.logger.error('Telemetry failed:', error);
      }
    }, 5 * 60 * 1000);
  }

  private async registerDevice(): Promise<void> {
    try {
      const deviceInfo = this.getDeviceInfo();
      const config = this.getConfiguration();
      
      const response = await this.apiClient.post('/devices/api/register', {
        ...deviceInfo,
        configuration: config,
      });
      
      if (response.success) {
        this.logger.info('Device registered successfully');
      } else {
        this.logger.error('Device registration failed:', response.error);
      }
    } catch (error) {
      this.logger.error('Device registration error:', error);
    }
  }

  private async sendHeartbeat(): Promise<void> {
    try {
      const deviceInfo = this.getDeviceInfo();
      
      const response = await this.apiClient.post('/devices/api/heartbeat', {
        deviceId: deviceInfo.id,
        timestamp: new Date().toISOString(),
        status: 'online',
      });
      
      if (!response.success) {
        this.logger.error('Heartbeat failed:', response.error);
      }
    } catch (error) {
      this.logger.error('Heartbeat error:', error);
    }
  }

  private async sendTelemetry(): Promise<void> {
    try {
      const deviceInfo = this.getDeviceInfo();
      
      const telemetryData = {
        deviceId: deviceInfo.id,
        timestamp: new Date().toISOString(),
        cpuUsage: await this.getCpuUsage(),
        memoryUsage: ((deviceInfo.totalMemory - deviceInfo.freeMemory) / deviceInfo.totalMemory) * 100,
        diskUsage: await this.getDiskUsage(),
        uptime: deviceInfo.uptime,
        networkSpeed: await this.getNetworkSpeed(),
      };
      
      const response = await this.apiClient.post('/devices/api/telemetry', telemetryData);
      
      if (!response.success) {
        this.logger.error('Telemetry failed:', response.error);
      }
    } catch (error) {
      this.logger.error('Telemetry error:', error);
    }
  }

  private async getCpuUsage(): Promise<number> {
    return new Promise((resolve) => {
      const startUsage = process.cpuUsage();
      
      setTimeout(() => {
        const endUsage = process.cpuUsage(startUsage);
        const totalUsage = endUsage.user + endUsage.system;
        const percentage = (totalUsage / 1000000) * 100; // Convert to percentage
        resolve(Math.min(percentage, 100));
      }, 1000);
    });
  }

  private async getDiskUsage(): Promise<number> {
    try {
      const fs = require('fs');
      const stats = fs.statSync(process.cwd());
      // This is a simplified disk usage calculation
      // In a real implementation, you'd use a more accurate method
      return 50; // Placeholder
    } catch (error) {
      return 0;
    }
  }

  private async getNetworkSpeed(): Promise<number> {
    // Placeholder for network speed calculation
    // In a real implementation, you'd measure actual network throughput
    return 100; // Mbps
  }

  public async executeCommand(command: any): Promise<void> {
    this.logger.info('Executing command:', command);
    
    try {
      switch (command.type) {
        case 'update_config':
          this.updateConfiguration(command.payload);
          break;
          
        case 'restart':
          // Restart the application
          const { app } = require('electron');
          app.relaunch();
          app.exit();
          break;
          
        case 'shutdown':
          // Shutdown the application
          const { app: shutdownApp } = require('electron');
          shutdownApp.quit();
          break;
          
        case 'clear_cache':
          // Clear application cache
          this.clearCache();
          break;
          
        case 'update_software':
          // Trigger software update
          const { autoUpdater } = require('electron-updater');
          autoUpdater.checkForUpdatesAndNotify();
          break;
          
        default:
          this.logger.warn('Unknown command type:', command.type);
      }
      
      // Acknowledge command execution
      await this.acknowledgeCommand(command.id, 'completed');
      
    } catch (error) {
      this.logger.error('Command execution failed:', error);
      await this.acknowledgeCommand(command.id, 'failed', error.message);
    }
  }

  private async acknowledgeCommand(commandId: string, status: string, error?: string): Promise<void> {
    try {
      await this.apiClient.post(`/devices/api/commands/${commandId}/ack`, {
        status,
        error,
        timestamp: new Date().toISOString(),
      });
    } catch (ackError) {
      this.logger.error('Failed to acknowledge command:', ackError);
    }
  }

  private clearCache(): void {
    // Clear application cache
    const { session } = require('electron');
    session.defaultSession.clearCache();
    this.logger.info('Application cache cleared');
  }
}