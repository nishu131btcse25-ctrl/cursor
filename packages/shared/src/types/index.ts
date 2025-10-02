// Core entity types
export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  organizationId: string;
  isActive: boolean;
  lastLoginAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export enum UserRole {
  SUPER_ADMIN = 'super_admin',
  ORG_ADMIN = 'org_admin',
  CONTENT_MANAGER = 'content_manager',
  DEVICE_OPERATOR = 'device_operator',
  VIEWER = 'viewer'
}

export interface Organization {
  id: string;
  name: string;
  slug: string;
  settings: OrganizationSettings;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface OrganizationSettings {
  maxDevices: number;
  maxStorage: number; // in bytes
  allowedDomains: string[];
  features: string[];
}

// Asset Management
export interface Asset {
  id: string;
  organizationId: string;
  name: string;
  description?: string;
  type: AssetType;
  mimeType: string;
  size: number;
  duration?: number; // for video/audio assets
  url: string;
  thumbnailUrl?: string;
  metadata: AssetMetadata;
  tags: string[];
  status: AssetStatus;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

export enum AssetType {
  IMAGE = 'image',
  VIDEO = 'video',
  AUDIO = 'audio',
  DOCUMENT = 'document',
  WEB_PAGE = 'web_page',
  WIDGET = 'widget'
}

export enum AssetStatus {
  UPLOADING = 'uploading',
  PROCESSING = 'processing',
  READY = 'ready',
  FAILED = 'failed',
  ARCHIVED = 'archived'
}

export interface AssetMetadata {
  width?: number;
  height?: number;
  duration?: number;
  bitrate?: number;
  fps?: number;
  codec?: string;
  [key: string]: any;
}

// Template and Layout
export interface Template {
  id: string;
  organizationId: string;
  name: string;
  description?: string;
  thumbnail?: string;
  zones: Zone[];
  settings: TemplateSettings;
  isPublic: boolean;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Zone {
  id: string;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  zIndex: number;
  type: ZoneType;
  settings: ZoneSettings;
}

export enum ZoneType {
  MEDIA = 'media',
  TEXT = 'text',
  WEB = 'web',
  WIDGET = 'widget',
  LIVE_FEED = 'live_feed'
}

export interface ZoneSettings {
  backgroundColor?: string;
  borderRadius?: number;
  opacity?: number;
  transition?: TransitionEffect;
  autoplay?: boolean;
  loop?: boolean;
  volume?: number;
  [key: string]: any;
}

export interface TransitionEffect {
  type: 'fade' | 'slide' | 'zoom' | 'none';
  duration: number;
  easing: string;
}

export interface TemplateSettings {
  width: number;
  height: number;
  backgroundColor: string;
  refreshInterval?: number;
}

// Playlist and Scheduling
export interface Playlist {
  id: string;
  organizationId: string;
  name: string;
  description?: string;
  items: PlaylistItem[];
  settings: PlaylistSettings;
  isActive: boolean;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface PlaylistItem {
  id: string;
  assetId?: string;
  templateId?: string;
  duration: number; // in seconds
  order: number;
  conditions?: PlaybackCondition[];
  zoneOverrides?: Record<string, ZoneContent>;
}

export interface ZoneContent {
  assetId?: string;
  text?: string;
  url?: string;
  settings?: ZoneSettings;
}

export interface PlaylistSettings {
  loop: boolean;
  shuffle: boolean;
  transitionDuration: number;
}

export interface Schedule {
  id: string;
  organizationId: string;
  name: string;
  playlistId: string;
  deviceIds: string[];
  startDate: Date;
  endDate?: Date;
  timeSlots: TimeSlot[];
  priority: number;
  isActive: boolean;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface TimeSlot {
  dayOfWeek: number; // 0-6, Sunday = 0
  startTime: string; // HH:mm format
  endTime: string; // HH:mm format
}

export interface PlaybackCondition {
  type: 'date_range' | 'time_range' | 'weather' | 'custom';
  parameters: Record<string, any>;
}

// Device Management
export interface Device {
  id: string;
  organizationId: string;
  name: string;
  description?: string;
  type: DeviceType;
  location?: DeviceLocation;
  status: DeviceStatus;
  lastSeen?: Date;
  version: string;
  capabilities: DeviceCapabilities;
  settings: DeviceSettings;
  currentPlaylistId?: string;
  tags: string[];
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

export enum DeviceType {
  DISPLAY = 'display',
  KIOSK = 'kiosk',
  LED_WALL = 'led_wall',
  PROJECTOR = 'projector',
  MOBILE = 'mobile'
}

export enum DeviceStatus {
  ONLINE = 'online',
  OFFLINE = 'offline',
  MAINTENANCE = 'maintenance',
  ERROR = 'error'
}

export interface DeviceLocation {
  name: string;
  address?: string;
  coordinates?: {
    lat: number;
    lng: number;
  };
}

export interface DeviceCapabilities {
  resolution: {
    width: number;
    height: number;
  };
  supportedFormats: string[];
  hasAudio: boolean;
  hasTouchScreen: boolean;
  hasCamera: boolean;
  storage: number; // in bytes
  ram: number; // in bytes
}

export interface DeviceSettings {
  brightness: number;
  volume: number;
  orientation: 'landscape' | 'portrait';
  sleepSchedule?: SleepSchedule;
  updateChannel: 'stable' | 'beta' | 'dev';
  offlineMode: boolean;
  maxCacheSize: number; // in bytes
}

export interface SleepSchedule {
  enabled: boolean;
  sleepTime: string; // HH:mm format
  wakeTime: string; // HH:mm format
  weekdays: number[]; // 0-6, Sunday = 0
}

// Telemetry and Analytics
export interface TelemetryEvent {
  id: string;
  deviceId: string;
  organizationId: string;
  type: TelemetryEventType;
  data: Record<string, any>;
  timestamp: Date;
}

export enum TelemetryEventType {
  DEVICE_ONLINE = 'device_online',
  DEVICE_OFFLINE = 'device_offline',
  PLAYLIST_START = 'playlist_start',
  PLAYLIST_END = 'playlist_end',
  ASSET_PLAY = 'asset_play',
  ASSET_ERROR = 'asset_error',
  SYSTEM_ERROR = 'system_error',
  USER_INTERACTION = 'user_interaction',
  PERFORMANCE_METRIC = 'performance_metric'
}

export interface Analytics {
  deviceUptime: Record<string, number>;
  contentPlaytime: Record<string, number>;
  errorCounts: Record<string, number>;
  userEngagement: Record<string, number>;
}

// API Response Types
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  pagination?: PaginationInfo;
}

export interface PaginationInfo {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

// WebSocket Message Types
export interface WebSocketMessage {
  type: string;
  payload: any;
  timestamp: Date;
}

export interface DeviceCommand {
  id: string;
  deviceId: string;
  type: DeviceCommandType;
  payload: any;
  status: 'pending' | 'sent' | 'acknowledged' | 'failed';
  createdAt: Date;
  executedAt?: Date;
}

export enum DeviceCommandType {
  UPDATE_PLAYLIST = 'update_playlist',
  UPDATE_SETTINGS = 'update_settings',
  RESTART = 'restart',
  SHUTDOWN = 'shutdown',
  CLEAR_CACHE = 'clear_cache',
  UPDATE_SOFTWARE = 'update_software',
  TAKE_SCREENSHOT = 'take_screenshot'
}

// Authentication and Authorization
export interface AuthToken {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  tokenType: string;
}

export interface Permission {
  resource: string;
  action: string;
  conditions?: Record<string, any>;
}

export interface RolePermissions {
  [UserRole.SUPER_ADMIN]: Permission[];
  [UserRole.ORG_ADMIN]: Permission[];
  [UserRole.CONTENT_MANAGER]: Permission[];
  [UserRole.DEVICE_OPERATOR]: Permission[];
  [UserRole.VIEWER]: Permission[];
}