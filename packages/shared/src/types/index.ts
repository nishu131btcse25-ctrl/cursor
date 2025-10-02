// User and Authentication Types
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
  subscription: SubscriptionTier;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface OrganizationSettings {
  maxDevices: number;
  maxStorage: number; // in bytes
  allowedDomains: string[];
  brandingConfig: BrandingConfig;
}

export interface BrandingConfig {
  logoUrl?: string;
  primaryColor: string;
  secondaryColor: string;
  fontFamily: string;
}

export enum SubscriptionTier {
  FREE = 'free',
  BASIC = 'basic',
  PROFESSIONAL = 'professional',
  ENTERPRISE = 'enterprise'
}

// Asset Management Types
export interface Asset {
  id: string;
  organizationId: string;
  name: string;
  originalName: string;
  mimeType: string;
  size: number;
  duration?: number; // for video/audio assets
  dimensions?: AssetDimensions;
  url: string;
  thumbnailUrl?: string;
  metadata: AssetMetadata;
  tags: string[];
  status: AssetStatus;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface AssetDimensions {
  width: number;
  height: number;
}

export interface AssetMetadata {
  [key: string]: any;
  processingInfo?: ProcessingInfo;
}

export interface ProcessingInfo {
  originalFormat: string;
  processedFormats: string[];
  compressionRatio?: number;
  processingTime: number;
}

export enum AssetStatus {
  UPLOADING = 'uploading',
  PROCESSING = 'processing',
  READY = 'ready',
  ERROR = 'error',
  ARCHIVED = 'archived'
}

// Template and Layout Types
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
  properties: ZoneProperties;
}

export enum ZoneType {
  MEDIA = 'media',
  TEXT = 'text',
  WEB = 'web',
  WEATHER = 'weather',
  RSS = 'rss',
  CLOCK = 'clock',
  QR_CODE = 'qr_code'
}

export interface ZoneProperties {
  [key: string]: any;
  backgroundColor?: string;
  borderRadius?: number;
  padding?: number;
  overflow?: 'hidden' | 'visible' | 'scroll';
}

export interface TemplateSettings {
  resolution: Resolution;
  orientation: 'landscape' | 'portrait';
  backgroundColor: string;
  duration?: number; // default duration for media zones
}

export interface Resolution {
  width: number;
  height: number;
}

// Playlist and Scheduling Types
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
  type: 'template' | 'asset';
  resourceId: string; // template or asset ID
  duration: number; // in seconds
  order: number;
  conditions?: PlaybackConditions;
}

export interface PlaybackConditions {
  startDate?: Date;
  endDate?: Date;
  timeRanges?: TimeRange[];
  daysOfWeek?: number[]; // 0-6, Sunday = 0
  weatherConditions?: string[];
}

export interface TimeRange {
  start: string; // HH:mm format
  end: string; // HH:mm format
}

export interface PlaylistSettings {
  loop: boolean;
  shuffle: boolean;
  transitionType: TransitionType;
  transitionDuration: number; // in milliseconds
}

export enum TransitionType {
  NONE = 'none',
  FADE = 'fade',
  SLIDE_LEFT = 'slide_left',
  SLIDE_RIGHT = 'slide_right',
  SLIDE_UP = 'slide_up',
  SLIDE_DOWN = 'slide_down'
}

// Device Management Types
export interface Device {
  id: string;
  organizationId: string;
  name: string;
  description?: string;
  type: DeviceType;
  status: DeviceStatus;
  location?: DeviceLocation;
  configuration: DeviceConfiguration;
  currentPlaylistId?: string;
  lastSeen?: Date;
  version: string;
  capabilities: DeviceCapabilities;
  telemetry: DeviceTelemetry;
  createdAt: Date;
  updatedAt: Date;
}

export enum DeviceType {
  ANDROID = 'android',
  WINDOWS = 'windows',
  LINUX = 'linux',
  RASPBERRY_PI = 'raspberry_pi',
  WEB_BROWSER = 'web_browser'
}

export enum DeviceStatus {
  ONLINE = 'online',
  OFFLINE = 'offline',
  UPDATING = 'updating',
  ERROR = 'error',
  MAINTENANCE = 'maintenance'
}

export interface DeviceLocation {
  name: string;
  address?: string;
  coordinates?: {
    latitude: number;
    longitude: number;
  };
  timezone: string;
}

export interface DeviceConfiguration {
  resolution: Resolution;
  orientation: 'landscape' | 'portrait';
  volume: number; // 0-100
  brightness: number; // 0-100
  autoStart: boolean;
  kioskMode: boolean;
  updateSchedule: UpdateSchedule;
  networkSettings: NetworkSettings;
}

export interface UpdateSchedule {
  enabled: boolean;
  time: string; // HH:mm format
  daysOfWeek: number[]; // 0-6, Sunday = 0
}

export interface NetworkSettings {
  wifiSSID?: string;
  proxyUrl?: string;
  dnsServers?: string[];
}

export interface DeviceCapabilities {
  maxResolution: Resolution;
  supportedFormats: string[];
  hasAudio: boolean;
  hasTouchscreen: boolean;
  hasCamera: boolean;
  storage: StorageInfo;
}

export interface StorageInfo {
  total: number; // in bytes
  available: number; // in bytes
}

export interface DeviceTelemetry {
  cpuUsage: number; // percentage
  memoryUsage: number; // percentage
  diskUsage: number; // percentage
  temperature?: number; // celsius
  uptime: number; // seconds
  networkSpeed?: number; // mbps
  lastUpdated: Date;
}

// Analytics and Reporting Types
export interface AnalyticsEvent {
  id: string;
  organizationId: string;
  deviceId: string;
  type: EventType;
  data: EventData;
  timestamp: Date;
}

export enum EventType {
  PLAYBACK_START = 'playback_start',
  PLAYBACK_END = 'playback_end',
  DEVICE_ONLINE = 'device_online',
  DEVICE_OFFLINE = 'device_offline',
  ERROR = 'error',
  USER_INTERACTION = 'user_interaction',
  CONTENT_DOWNLOAD = 'content_download'
}

export interface EventData {
  [key: string]: any;
  playlistId?: string;
  assetId?: string;
  templateId?: string;
  errorMessage?: string;
  duration?: number;
}

// API Response Types
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: ApiError;
  pagination?: PaginationInfo;
}

export interface ApiError {
  code: string;
  message: string;
  details?: any;
}

export interface PaginationInfo {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

// WebSocket Types
export interface WebSocketMessage {
  type: string;
  payload: any;
  timestamp: Date;
}

export interface DeviceCommand {
  id: string;
  deviceId: string;
  type: CommandType;
  payload: any;
  status: CommandStatus;
  createdAt: Date;
  executedAt?: Date;
}

export enum CommandType {
  UPDATE_PLAYLIST = 'update_playlist',
  UPDATE_CONFIG = 'update_config',
  RESTART = 'restart',
  SHUTDOWN = 'shutdown',
  CLEAR_CACHE = 'clear_cache',
  TAKE_SCREENSHOT = 'take_screenshot',
  UPDATE_SOFTWARE = 'update_software'
}

export enum CommandStatus {
  PENDING = 'pending',
  SENT = 'sent',
  ACKNOWLEDGED = 'acknowledged',
  COMPLETED = 'completed',
  FAILED = 'failed',
  TIMEOUT = 'timeout'
}

// Content Delivery Types
export interface ContentManifest {
  version: string;
  deviceId: string;
  playlist: Playlist;
  assets: Asset[];
  templates: Template[];
  checksum: string;
  generatedAt: Date;
}

export interface SyncStatus {
  deviceId: string;
  lastSyncAt: Date;
  manifestVersion: string;
  pendingAssets: string[];
  failedAssets: string[];
  syncProgress: number; // 0-100
}