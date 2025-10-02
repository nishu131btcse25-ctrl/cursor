import { app, BrowserWindow, ipcMain, screen, globalShortcut, Menu, dialog } from 'electron';
import { autoUpdater } from 'electron-updater';
import Store from 'electron-store';
import path from 'path';
import { DeviceManager } from './services/deviceManager';
import { ContentManager } from './services/contentManager';
import { TelemetryService } from './services/telemetryService';
import { UpdateService } from './services/updateService';
import { Logger } from './utils/logger';

// Initialize services
const logger = new Logger();
const store = new Store();
const deviceManager = new DeviceManager(store, logger);
const contentManager = new ContentManager(store, logger);
const telemetryService = new TelemetryService(store, logger);
const updateService = new UpdateService(logger);

let mainWindow: BrowserWindow | null = null;
let isKioskMode = false;

// Enable live reload for development
if (process.env.NODE_ENV === 'development') {
  require('electron-reload')(__dirname, {
    electron: path.join(__dirname, '../../node_modules/.bin/electron'),
    hardResetMethod: 'exit'
  });
}

const createWindow = (): void => {
  const primaryDisplay = screen.getPrimaryDisplay();
  const { width, height } = primaryDisplay.workAreaSize;

  // Get device configuration
  const config = deviceManager.getConfiguration();
  
  mainWindow = new BrowserWindow({
    width: config.resolution?.width || width,
    height: config.resolution?.height || height,
    x: 0,
    y: 0,
    fullscreen: config.kioskMode || false,
    frame: !config.kioskMode,
    autoHideMenuBar: config.kioskMode,
    kiosk: config.kioskMode,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      enableRemoteModule: false,
      preload: path.join(__dirname, 'preload.js'),
      webSecurity: !process.env.NODE_ENV || process.env.NODE_ENV === 'production',
    },
    show: false,
  });

  isKioskMode = config.kioskMode || false;

  // Load the renderer
  const isDev = process.env.NODE_ENV === 'development';
  const rendererUrl = isDev 
    ? 'http://localhost:3003' 
    : `file://${path.join(__dirname, '../renderer/out/index.html')}`;
  
  mainWindow.loadURL(rendererUrl);

  // Show window when ready
  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
    
    if (config.kioskMode) {
      mainWindow?.setFullScreen(true);
    }
    
    // Start services
    deviceManager.start();
    contentManager.start();
    telemetryService.start();
    
    logger.info('Application started successfully');
  });

  // Handle window closed
  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  // Prevent navigation away from the app
  mainWindow.webContents.on('will-navigate', (event, navigationUrl) => {
    const parsedUrl = new URL(navigationUrl);
    
    if (parsedUrl.origin !== rendererUrl) {
      event.preventDefault();
    }
  });

  // Handle new window requests
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    // Prevent opening new windows in kiosk mode
    if (isKioskMode) {
      return { action: 'deny' };
    }
    
    return { action: 'allow' };
  });

  // Development tools
  if (isDev) {
    mainWindow.webContents.openDevTools();
  }
};

// App event handlers
app.whenReady().then(() => {
  createWindow();
  
  // Set up global shortcuts for kiosk mode
  setupGlobalShortcuts();
  
  // Set up menu
  setupMenu();
  
  // Initialize auto-updater
  if (process.env.NODE_ENV === 'production') {
    updateService.initialize();
  }
  
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  // Stop services
  deviceManager.stop();
  contentManager.stop();
  telemetryService.stop();
  
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('before-quit', () => {
  // Cleanup
  globalShortcut.unregisterAll();
});

// Global shortcuts for kiosk mode
const setupGlobalShortcuts = () => {
  // Exit kiosk mode (Ctrl+Alt+Shift+E)
  globalShortcut.register('CommandOrControl+Alt+Shift+E', () => {
    if (isKioskMode && mainWindow) {
      const result = dialog.showMessageBoxSync(mainWindow, {
        type: 'question',
        buttons: ['Yes', 'No'],
        defaultId: 1,
        message: 'Exit kiosk mode?',
        detail: 'This will exit the application.',
      });
      
      if (result === 0) {
        app.quit();
      }
    }
  });

  // Refresh content (F5)
  globalShortcut.register('F5', () => {
    if (mainWindow) {
      mainWindow.webContents.reload();
    }
  });

  // Toggle developer tools (F12)
  globalShortcut.register('F12', () => {
    if (mainWindow && !isKioskMode) {
      mainWindow.webContents.toggleDevTools();
    }
  });
};

// Application menu
const setupMenu = () => {
  const template: Electron.MenuItemConstructorOptions[] = [
    {
      label: 'File',
      submenu: [
        {
          label: 'Settings',
          click: () => {
            // Open settings dialog
            if (mainWindow) {
              mainWindow.webContents.send('open-settings');
            }
          },
        },
        { type: 'separator' },
        {
          label: 'Exit',
          accelerator: process.platform === 'darwin' ? 'Cmd+Q' : 'Ctrl+Q',
          click: () => {
            app.quit();
          },
        },
      ],
    },
    {
      label: 'View',
      submenu: [
        { role: 'reload' },
        { role: 'forceReload' },
        { role: 'toggleDevTools' },
        { type: 'separator' },
        { role: 'resetZoom' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { type: 'separator' },
        { role: 'togglefullscreen' },
      ],
    },
    {
      label: 'Device',
      submenu: [
        {
          label: 'Sync Content',
          click: () => {
            contentManager.syncContent();
          },
        },
        {
          label: 'Check for Updates',
          click: () => {
            updateService.checkForUpdates();
          },
        },
        { type: 'separator' },
        {
          label: 'Device Info',
          click: () => {
            if (mainWindow) {
              mainWindow.webContents.send('show-device-info');
            }
          },
        },
      ],
    },
  ];

  if (process.platform === 'darwin') {
    template.unshift({
      label: app.getName(),
      submenu: [
        { role: 'about' },
        { type: 'separator' },
        { role: 'services' },
        { type: 'separator' },
        { role: 'hide' },
        { role: 'hideOthers' },
        { role: 'unhide' },
        { type: 'separator' },
        { role: 'quit' },
      ],
    });
  }

  const menu = Menu.buildFromTemplate(template);
  
  if (!isKioskMode) {
    Menu.setApplicationMenu(menu);
  } else {
    Menu.setApplicationMenu(null);
  }
};

// IPC handlers
ipcMain.handle('get-device-config', () => {
  return deviceManager.getConfiguration();
});

ipcMain.handle('update-device-config', (event, config) => {
  return deviceManager.updateConfiguration(config);
});

ipcMain.handle('get-content-manifest', () => {
  return contentManager.getManifest();
});

ipcMain.handle('sync-content', () => {
  return contentManager.syncContent();
});

ipcMain.handle('get-device-info', () => {
  return deviceManager.getDeviceInfo();
});

ipcMain.handle('send-telemetry', (event, data) => {
  return telemetryService.sendTelemetry(data);
});

ipcMain.handle('check-for-updates', () => {
  return updateService.checkForUpdates();
});

ipcMain.handle('restart-app', () => {
  app.relaunch();
  app.exit();
});

ipcMain.handle('exit-app', () => {
  app.quit();
});

// Handle app updates
autoUpdater.on('checking-for-update', () => {
  logger.info('Checking for updates...');
});

autoUpdater.on('update-available', (info) => {
  logger.info('Update available:', info);
  if (mainWindow) {
    mainWindow.webContents.send('update-available', info);
  }
});

autoUpdater.on('update-not-available', (info) => {
  logger.info('Update not available:', info);
});

autoUpdater.on('error', (err) => {
  logger.error('Auto-updater error:', err);
});

autoUpdater.on('download-progress', (progressObj) => {
  if (mainWindow) {
    mainWindow.webContents.send('update-progress', progressObj);
  }
});

autoUpdater.on('update-downloaded', (info) => {
  logger.info('Update downloaded:', info);
  if (mainWindow) {
    mainWindow.webContents.send('update-downloaded', info);
  }
});

// Error handling
process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception:', error);
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

export { mainWindow };