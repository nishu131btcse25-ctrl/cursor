import { z } from 'zod';

// User Schemas
export const UserRoleSchema = z.enum(['super_admin', 'org_admin', 'content_manager', 'device_operator', 'viewer']);

export const UserSchema = z.object({
  id: z.string().uuid(),
  email: z.string().email(),
  firstName: z.string().min(1).max(50),
  lastName: z.string().min(1).max(50),
  role: UserRoleSchema,
  organizationId: z.string().uuid(),
  isActive: z.boolean(),
  lastLoginAt: z.date().optional(),
  createdAt: z.date(),
  updatedAt: z.date()
});

export const CreateUserSchema = z.object({
  email: z.string().email(),
  firstName: z.string().min(1).max(50),
  lastName: z.string().min(1).max(50),
  role: UserRoleSchema,
  organizationId: z.string().uuid()
});

export const UpdateUserSchema = CreateUserSchema.partial();

// Organization Schemas
export const SubscriptionTierSchema = z.enum(['free', 'basic', 'professional', 'enterprise']);

export const BrandingConfigSchema = z.object({
  logoUrl: z.string().url().optional(),
  primaryColor: z.string().regex(/^#[0-9A-F]{6}$/i),
  secondaryColor: z.string().regex(/^#[0-9A-F]{6}$/i),
  fontFamily: z.string().min(1)
});

export const OrganizationSettingsSchema = z.object({
  maxDevices: z.number().int().positive(),
  maxStorage: z.number().int().positive(),
  allowedDomains: z.array(z.string()),
  brandingConfig: BrandingConfigSchema
});

export const OrganizationSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(100),
  slug: z.string().min(1).max(50).regex(/^[a-z0-9-]+$/),
  settings: OrganizationSettingsSchema,
  subscription: SubscriptionTierSchema,
  isActive: z.boolean(),
  createdAt: z.date(),
  updatedAt: z.date()
});

export const CreateOrganizationSchema = z.object({
  name: z.string().min(1).max(100),
  slug: z.string().min(1).max(50).regex(/^[a-z0-9-]+$/),
  subscription: SubscriptionTierSchema.default('free')
});

// Asset Schemas
export const AssetStatusSchema = z.enum(['uploading', 'processing', 'ready', 'error', 'archived']);

export const AssetDimensionsSchema = z.object({
  width: z.number().int().positive(),
  height: z.number().int().positive()
});

export const ProcessingInfoSchema = z.object({
  originalFormat: z.string(),
  processedFormats: z.array(z.string()),
  compressionRatio: z.number().optional(),
  processingTime: z.number()
});

export const AssetMetadataSchema = z.record(z.any()).extend({
  processingInfo: ProcessingInfoSchema.optional()
});

export const AssetSchema = z.object({
  id: z.string().uuid(),
  organizationId: z.string().uuid(),
  name: z.string().min(1).max(255),
  originalName: z.string().min(1).max(255),
  mimeType: z.string(),
  size: z.number().int().positive(),
  duration: z.number().optional(),
  dimensions: AssetDimensionsSchema.optional(),
  url: z.string().url(),
  thumbnailUrl: z.string().url().optional(),
  metadata: AssetMetadataSchema,
  tags: z.array(z.string()),
  status: AssetStatusSchema,
  createdBy: z.string().uuid(),
  createdAt: z.date(),
  updatedAt: z.date()
});

export const CreateAssetSchema = z.object({
  name: z.string().min(1).max(255),
  tags: z.array(z.string()).default([])
});

// Template and Zone Schemas
export const ZoneTypeSchema = z.enum(['media', 'text', 'web', 'weather', 'rss', 'clock', 'qr_code']);

export const ZonePropertiesSchema = z.record(z.any()).extend({
  backgroundColor: z.string().optional(),
  borderRadius: z.number().optional(),
  padding: z.number().optional(),
  overflow: z.enum(['hidden', 'visible', 'scroll']).optional()
});

export const ZoneSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(100),
  x: z.number().min(0),
  y: z.number().min(0),
  width: z.number().positive(),
  height: z.number().positive(),
  zIndex: z.number().int(),
  type: ZoneTypeSchema,
  properties: ZonePropertiesSchema
});

export const ResolutionSchema = z.object({
  width: z.number().int().positive(),
  height: z.number().int().positive()
});

export const TemplateSettingsSchema = z.object({
  resolution: ResolutionSchema,
  orientation: z.enum(['landscape', 'portrait']),
  backgroundColor: z.string().regex(/^#[0-9A-F]{6}$/i),
  duration: z.number().positive().optional()
});

export const TemplateSchema = z.object({
  id: z.string().uuid(),
  organizationId: z.string().uuid(),
  name: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  thumbnail: z.string().url().optional(),
  zones: z.array(ZoneSchema),
  settings: TemplateSettingsSchema,
  isPublic: z.boolean(),
  createdBy: z.string().uuid(),
  createdAt: z.date(),
  updatedAt: z.date()
});

export const CreateTemplateSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  zones: z.array(ZoneSchema.omit({ id: true })),
  settings: TemplateSettingsSchema,
  isPublic: z.boolean().default(false)
});

// Playlist Schemas
export const TimeRangeSchema = z.object({
  start: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/),
  end: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
});

export const PlaybackConditionsSchema = z.object({
  startDate: z.date().optional(),
  endDate: z.date().optional(),
  timeRanges: z.array(TimeRangeSchema).optional(),
  daysOfWeek: z.array(z.number().int().min(0).max(6)).optional(),
  weatherConditions: z.array(z.string()).optional()
});

export const PlaylistItemSchema = z.object({
  id: z.string().uuid(),
  type: z.enum(['template', 'asset']),
  resourceId: z.string().uuid(),
  duration: z.number().positive(),
  order: z.number().int().min(0),
  conditions: PlaybackConditionsSchema.optional()
});

export const TransitionTypeSchema = z.enum(['none', 'fade', 'slide_left', 'slide_right', 'slide_up', 'slide_down']);

export const PlaylistSettingsSchema = z.object({
  loop: z.boolean(),
  shuffle: z.boolean(),
  transitionType: TransitionTypeSchema,
  transitionDuration: z.number().int().min(0)
});

export const PlaylistSchema = z.object({
  id: z.string().uuid(),
  organizationId: z.string().uuid(),
  name: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  items: z.array(PlaylistItemSchema),
  settings: PlaylistSettingsSchema,
  isActive: z.boolean(),
  createdBy: z.string().uuid(),
  createdAt: z.date(),
  updatedAt: z.date()
});

export const CreatePlaylistSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  items: z.array(PlaylistItemSchema.omit({ id: true })),
  settings: PlaylistSettingsSchema,
  isActive: z.boolean().default(true)
});

// Device Schemas
export const DeviceTypeSchema = z.enum(['android', 'windows', 'linux', 'raspberry_pi', 'web_browser']);
export const DeviceStatusSchema = z.enum(['online', 'offline', 'updating', 'error', 'maintenance']);

export const DeviceLocationSchema = z.object({
  name: z.string().min(1).max(100),
  address: z.string().max(200).optional(),
  coordinates: z.object({
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180)
  }).optional(),
  timezone: z.string()
});

export const UpdateScheduleSchema = z.object({
  enabled: z.boolean(),
  time: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/),
  daysOfWeek: z.array(z.number().int().min(0).max(6))
});

export const NetworkSettingsSchema = z.object({
  wifiSSID: z.string().optional(),
  proxyUrl: z.string().url().optional(),
  dnsServers: z.array(z.string().ip()).optional()
});

export const DeviceConfigurationSchema = z.object({
  resolution: ResolutionSchema,
  orientation: z.enum(['landscape', 'portrait']),
  volume: z.number().int().min(0).max(100),
  brightness: z.number().int().min(0).max(100),
  autoStart: z.boolean(),
  kioskMode: z.boolean(),
  updateSchedule: UpdateScheduleSchema,
  networkSettings: NetworkSettingsSchema
});

export const StorageInfoSchema = z.object({
  total: z.number().int().positive(),
  available: z.number().int().min(0)
});

export const DeviceCapabilitiesSchema = z.object({
  maxResolution: ResolutionSchema,
  supportedFormats: z.array(z.string()),
  hasAudio: z.boolean(),
  hasTouchscreen: z.boolean(),
  hasCamera: z.boolean(),
  storage: StorageInfoSchema
});

export const DeviceTelemetrySchema = z.object({
  cpuUsage: z.number().min(0).max(100),
  memoryUsage: z.number().min(0).max(100),
  diskUsage: z.number().min(0).max(100),
  temperature: z.number().optional(),
  uptime: z.number().int().min(0),
  networkSpeed: z.number().optional(),
  lastUpdated: z.date()
});

export const DeviceSchema = z.object({
  id: z.string().uuid(),
  organizationId: z.string().uuid(),
  name: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  type: DeviceTypeSchema,
  status: DeviceStatusSchema,
  location: DeviceLocationSchema.optional(),
  configuration: DeviceConfigurationSchema,
  currentPlaylistId: z.string().uuid().optional(),
  lastSeen: z.date().optional(),
  version: z.string(),
  capabilities: DeviceCapabilitiesSchema,
  telemetry: DeviceTelemetrySchema,
  createdAt: z.date(),
  updatedAt: z.date()
});

export const CreateDeviceSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  type: DeviceTypeSchema,
  location: DeviceLocationSchema.optional(),
  configuration: DeviceConfigurationSchema
});

export const UpdateDeviceSchema = CreateDeviceSchema.partial();

// Command Schemas
export const CommandTypeSchema = z.enum([
  'update_playlist',
  'update_config',
  'restart',
  'shutdown',
  'clear_cache',
  'take_screenshot',
  'update_software'
]);

export const CommandStatusSchema = z.enum(['pending', 'sent', 'acknowledged', 'completed', 'failed', 'timeout']);

export const DeviceCommandSchema = z.object({
  id: z.string().uuid(),
  deviceId: z.string().uuid(),
  type: CommandTypeSchema,
  payload: z.record(z.any()),
  status: CommandStatusSchema,
  createdAt: z.date(),
  executedAt: z.date().optional()
});

export const CreateDeviceCommandSchema = z.object({
  deviceId: z.string().uuid(),
  type: CommandTypeSchema,
  payload: z.record(z.any())
});

// Analytics Schemas
export const EventTypeSchema = z.enum([
  'playback_start',
  'playback_end',
  'device_online',
  'device_offline',
  'error',
  'user_interaction',
  'content_download'
]);

export const EventDataSchema = z.record(z.any()).extend({
  playlistId: z.string().uuid().optional(),
  assetId: z.string().uuid().optional(),
  templateId: z.string().uuid().optional(),
  errorMessage: z.string().optional(),
  duration: z.number().optional()
});

export const AnalyticsEventSchema = z.object({
  id: z.string().uuid(),
  organizationId: z.string().uuid(),
  deviceId: z.string().uuid(),
  type: EventTypeSchema,
  data: EventDataSchema,
  timestamp: z.date()
});

export const CreateAnalyticsEventSchema = z.object({
  deviceId: z.string().uuid(),
  type: EventTypeSchema,
  data: EventDataSchema
});

// API Response Schemas
export const ApiErrorSchema = z.object({
  code: z.string(),
  message: z.string(),
  details: z.any().optional()
});

export const PaginationInfoSchema = z.object({
  page: z.number().int().positive(),
  limit: z.number().int().positive(),
  total: z.number().int().min(0),
  totalPages: z.number().int().min(0)
});

export const ApiResponseSchema = z.object({
  success: z.boolean(),
  data: z.any().optional(),
  error: ApiErrorSchema.optional(),
  pagination: PaginationInfoSchema.optional()
});

// Query Schemas
export const PaginationQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20)
});

export const SortQuerySchema = z.object({
  sortBy: z.string().optional(),
  sortOrder: z.enum(['asc', 'desc']).default('desc')
});

export const FilterQuerySchema = z.object({
  search: z.string().optional(),
  status: z.string().optional(),
  type: z.string().optional(),
  organizationId: z.string().uuid().optional()
});

export const BaseQuerySchema = PaginationQuerySchema.merge(SortQuerySchema).merge(FilterQuerySchema);