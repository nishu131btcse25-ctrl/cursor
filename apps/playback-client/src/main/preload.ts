import { contextBridge, ipcRenderer } from 'electron';

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('electronAPI', {
  // Device management
  getDeviceConfig: () => ipcRenderer.invoke('get-device-config'),
  updateDeviceConfig: (config: any) => ipcRenderer.invoke('update-device-config', config),
  getDeviceInfo: () => ipcRenderer.invoke('get-device-info'),

  // Content management
  getContentManifest: () => ipcRenderer.invoke('get-content-manifest'),
  syncContent: () => ipcRenderer.invoke('sync-content'),

  // Telemetry
  sendTelemetry: (data: any) => ipcRenderer.invoke('send-telemetry', data),

  // Updates
  checkForUpdates: () => ipcRenderer.invoke('check-for-updates'),

  // App control
  restartApp: () => ipcRenderer.invoke('restart-app'),
  exitApp: () => ipcRenderer.invoke('exit-app'),

  // Event listeners
  onUpdateAvailable: (callback: (info: any) => void) => {
    ipcRenderer.on('update-available', (event, info) => callback(info));
  },
  onUpdateProgress: (callback: (progress: any) => void) => {
    ipcRenderer.on('update-progress', (event, progress) => callback(progress));
  },
  onUpdateDownloaded: (callback: (info: any) => void) => {
    ipcRenderer.on('update-downloaded', (event, info) => callback(info));
  },
  onOpenSettings: (callback: () => void) => {
    ipcRenderer.on('open-settings', () => callback());
  },
  onShowDeviceInfo: (callback: () => void) => {
    ipcRenderer.on('show-device-info', () => callback());
  },

  // Remove listeners
  removeAllListeners: (channel: string) => {
    ipcRenderer.removeAllListeners(channel);
  },
});

// Type definitions for the exposed API
export interface ElectronAPI {
  getDeviceConfig: () => Promise<any>;
  updateDeviceConfig: (config: any) => Promise<any>;
  getDeviceInfo: () => Promise<any>;
  getContentManifest: () => Promise<any>;
  syncContent: () => Promise<any>;
  sendTelemetry: (data: any) => Promise<any>;
  checkForUpdates: () => Promise<any>;
  restartApp: () => Promise<void>;
  exitApp: () => Promise<void>;
  onUpdateAvailable: (callback: (info: any) => void) => void;
  onUpdateProgress: (callback: (progress: any) => void) => void;
  onUpdateDownloaded: (callback: (info: any) => void) => void;
  onOpenSettings: (callback: () => void) => void;
  onShowDeviceInfo: (callback: () => void) => void;
  removeAllListeners: (channel: string) => void;
}

declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}