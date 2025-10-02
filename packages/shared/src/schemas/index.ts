import { z } from 'zod';
import { UserRole, AssetType, AssetStatus, ZoneType, DeviceType, DeviceStatus, TelemetryEventType, DeviceCommandType } from '../types';

// User schemas
export const CreateUserSchema = z.object({
  email: z.string().email(),
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  role: z.nativeEnum(UserRole),
  organizationId: z.string().uuid()
});

export const UpdateUserSchema = CreateUserSchema.partial();

export const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8)
});

// Organization schemas
export const CreateOrganizationSchema = z.object({
  name: z.string().min(1),
  slug: z.string().regex(/^[a-z0-9-]+$/),
  settings: z.object({
    maxDevices: z.number().positive(),
    maxStorage: z.number().positive(),
    allowedDomains: z.array(z.string()),
    features: z.array(z.string())
  })
});

export const UpdateOrganizationSchema = CreateOrganizationSchema.partial();

// Asset schemas
export const CreateAssetSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  type: z.nativeEnum(AssetType),
  tags: z.array(z.string()).default([])
});

export const UpdateAssetSchema = CreateAssetSchema.partial();

export const AssetUploadSchema = z.object({
  file: z.any(), // File object
  name: z.string().min(1),
  description: z.string().optional(),
  tags: z.array(z.string()).default([])
});

// Template schemas
export const ZoneSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1),
  x: z.number().min(0),
  y: z.number().min(0),
  width: z.number().positive(),
  height: z.number().positive(),
  zIndex: z.number().min(0),
  type: z.nativeEnum(ZoneType),
  settings: z.record(z.any()).default({})
});

export const CreateTemplateSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  zones: z.array(ZoneSchema),
  settings: z.object({
    width: z.number().positive(),
    height: z.number().positive(),
    backgroundColor: z.string().default('#000000'),
    refreshInterval: z.number().positive().optional()
  }),
  isPublic: z.boolean().default(false)
});

export const UpdateTemplateSchema = CreateTemplateSchema.partial();

// Playlist schemas
export const PlaylistItemSchema = z.object({
  id: z.string().uuid(),
  assetId: z.string().uuid().optional(),
  templateId: z.string().uuid().optional(),
  duration: z.number().positive(),
  order: z.number().min(0),
  conditions: z.array(z.object({
    type: z.enum(['date_range', 'time_range', 'weather', 'custom']),
    parameters: z.record(z.any())
  })).optional(),
  zoneOverrides: z.record(z.object({
    assetId: z.string().uuid().optional(),
    text: z.string().optional(),
    url: z.string().url().optional(),
    settings: z.record(z.any()).optional()
  })).optional()
});

export const CreatePlaylistSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  items: z.array(PlaylistItemSchema),
  settings: z.object({
    loop: z.boolean().default(true),
    shuffle: z.boolean().default(false),
    transitionDuration: z.number().min(0).default(1000)
  })
});

export const UpdatePlaylistSchema = CreatePlaylistSchema.partial();

// Schedule schemas
export const TimeSlotSchema = z.object({
  dayOfWeek: z.number().min(0).max(6),
  startTime: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/),
  endTime: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
});

export const CreateScheduleSchema = z.object({
  name: z.string().min(1),
  playlistId: z.string().uuid(),
  deviceIds: z.array(z.string().uuid()),
  startDate: z.string().datetime(),
  endDate: z.string().datetime().optional(),
  timeSlots: z.array(TimeSlotSchema),
  priority: z.number().min(0).default(0)
});

export const UpdateScheduleSchema = CreateScheduleSchema.partial();

// Device schemas
export const CreateDeviceSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  type: z.nativeEnum(DeviceType),
  location: z.object({
    name: z.string().min(1),
    address: z.string().optional(),
    coordinates: z.object({
      lat: z.number(),
      lng: z.number()
    }).optional()
  }).optional(),
  capabilities: z.object({
    resolution: z.object({
      width: z.number().positive(),
      height: z.number().positive()
    }),
    supportedFormats: z.array(z.string()),
    hasAudio: z.boolean(),
    hasTouchScreen: z.boolean(),
    hasCamera: z.boolean(),
    storage: z.number().positive(),
    ram: z.number().positive()
  }),
  settings: z.object({
    brightness: z.number().min(0).max(100).default(80),
    volume: z.number().min(0).max(100).default(50),
    orientation: z.enum(['landscape', 'portrait']).default('landscape'),
    sleepSchedule: z.object({
      enabled: z.boolean(),
      sleepTime: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/),
      wakeTime: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/),
      weekdays: z.array(z.number().min(0).max(6))
    }).optional(),
    updateChannel: z.enum(['stable', 'beta', 'dev']).default('stable'),
    offlineMode: z.boolean().default(true),
    maxCacheSize: z.number().positive().default(1073741824) // 1GB
  }),
  tags: z.array(z.string()).default([])
});

export const UpdateDeviceSchema = CreateDeviceSchema.partial();

export const DeviceRegistrationSchema = z.object({
  deviceId: z.string().min(1),
  name: z.string().min(1),
  type: z.nativeEnum(DeviceType),
  capabilities: z.object({
    resolution: z.object({
      width: z.number().positive(),
      height: z.number().positive()
    }),
    supportedFormats: z.array(z.string()),
    hasAudio: z.boolean(),
    hasTouchScreen: z.boolean(),
    hasCamera: z.boolean(),
    storage: z.number().positive(),
    ram: z.number().positive()
  }),
  version: z.string().min(1)
});

// Telemetry schemas
export const TelemetryEventSchema = z.object({
  type: z.nativeEnum(TelemetryEventType),
  data: z.record(z.any()),
  timestamp: z.string().datetime().optional()
});

export const DeviceCommandSchema = z.object({
  type: z.nativeEnum(DeviceCommandType),
  payload: z.record(z.any())
});

// Query parameter schemas
export const PaginationSchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(20)
});

export const SortSchema = z.object({
  sortBy: z.string().default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc')
});

export const FilterSchema = z.object({
  search: z.string().optional(),
  status: z.string().optional(),
  type: z.string().optional(),
  tags: z.array(z.string()).optional(),
  dateFrom: z.string().datetime().optional(),
  dateTo: z.string().datetime().optional()
});

export const QuerySchema = PaginationSchema.merge(SortSchema).merge(FilterSchema);

// WebSocket message schemas
export const WebSocketMessageSchema = z.object({
  type: z.string(),
  payload: z.any(),
  timestamp: z.string().datetime().optional()
});

// Export all schema types
export type CreateUserInput = z.infer<typeof CreateUserSchema>;
export type UpdateUserInput = z.infer<typeof UpdateUserSchema>;
export type LoginInput = z.infer<typeof LoginSchema>;
export type CreateOrganizationInput = z.infer<typeof CreateOrganizationSchema>;
export type UpdateOrganizationInput = z.infer<typeof UpdateOrganizationSchema>;
export type CreateAssetInput = z.infer<typeof CreateAssetSchema>;
export type UpdateAssetInput = z.infer<typeof UpdateAssetSchema>;
export type AssetUploadInput = z.infer<typeof AssetUploadSchema>;
export type CreateTemplateInput = z.infer<typeof CreateTemplateSchema>;
export type UpdateTemplateInput = z.infer<typeof UpdateTemplateSchema>;
export type CreatePlaylistInput = z.infer<typeof CreatePlaylistSchema>;
export type UpdatePlaylistInput = z.infer<typeof UpdatePlaylistSchema>;
export type CreateScheduleInput = z.infer<typeof CreateScheduleSchema>;
export type UpdateScheduleInput = z.infer<typeof UpdateScheduleSchema>;
export type CreateDeviceInput = z.infer<typeof CreateDeviceSchema>;
export type UpdateDeviceInput = z.infer<typeof UpdateDeviceSchema>;
export type DeviceRegistrationInput = z.infer<typeof DeviceRegistrationSchema>;
export type TelemetryEventInput = z.infer<typeof TelemetryEventSchema>;
export type DeviceCommandInput = z.infer<typeof DeviceCommandSchema>;
export type QueryInput = z.infer<typeof QuerySchema>;
export type WebSocketMessageInput = z.infer<typeof WebSocketMessageSchema>;