import {
  pgTable,
  uuid,
  varchar,
  text,
  integer,
  boolean,
  timestamp,
  jsonb,
  decimal,
  index,
  uniqueIndex,
  foreignKey
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// Organizations table
export const organizations = pgTable('organizations', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: varchar('name', { length: 255 }).notNull(),
  slug: varchar('slug', { length: 100 }).notNull().unique(),
  settings: jsonb('settings').notNull().default({}),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow()
}, (table) => ({
  slugIdx: uniqueIndex('organizations_slug_idx').on(table.slug)
}));

// Users table
export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  passwordHash: varchar('password_hash', { length: 255 }),
  firstName: varchar('first_name', { length: 100 }).notNull(),
  lastName: varchar('last_name', { length: 100 }).notNull(),
  role: varchar('role', { length: 50 }).notNull(),
  organizationId: uuid('organization_id').notNull(),
  isActive: boolean('is_active').notNull().default(true),
  lastLoginAt: timestamp('last_login_at'),
  emailVerifiedAt: timestamp('email_verified_at'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow()
}, (table) => ({
  emailIdx: uniqueIndex('users_email_idx').on(table.email),
  orgIdx: index('users_organization_idx').on(table.organizationId),
  orgFk: foreignKey({
    columns: [table.organizationId],
    foreignColumns: [organizations.id]
  })
}));

// OAuth accounts table
export const oauthAccounts = pgTable('oauth_accounts', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull(),
  provider: varchar('provider', { length: 50 }).notNull(),
  providerAccountId: varchar('provider_account_id', { length: 255 }).notNull(),
  accessToken: text('access_token'),
  refreshToken: text('refresh_token'),
  expiresAt: timestamp('expires_at'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow()
}, (table) => ({
  userIdx: index('oauth_accounts_user_idx').on(table.userId),
  providerIdx: uniqueIndex('oauth_accounts_provider_idx').on(table.provider, table.providerAccountId),
  userFk: foreignKey({
    columns: [table.userId],
    foreignColumns: [users.id]
  })
}));

// Assets table
export const assets = pgTable('assets', {
  id: uuid('id').primaryKey().defaultRandom(),
  organizationId: uuid('organization_id').notNull(),
  name: varchar('name', { length: 255 }).notNull(),
  description: text('description'),
  type: varchar('type', { length: 50 }).notNull(),
  mimeType: varchar('mime_type', { length: 100 }).notNull(),
  size: integer('size').notNull(),
  duration: integer('duration'), // in seconds
  url: varchar('url', { length: 500 }).notNull(),
  thumbnailUrl: varchar('thumbnail_url', { length: 500 }),
  metadata: jsonb('metadata').notNull().default({}),
  tags: jsonb('tags').notNull().default([]),
  status: varchar('status', { length: 50 }).notNull().default('ready'),
  createdBy: uuid('created_by').notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow()
}, (table) => ({
  orgIdx: index('assets_organization_idx').on(table.organizationId),
  typeIdx: index('assets_type_idx').on(table.type),
  statusIdx: index('assets_status_idx').on(table.status),
  createdByIdx: index('assets_created_by_idx').on(table.createdBy),
  orgFk: foreignKey({
    columns: [table.organizationId],
    foreignColumns: [organizations.id]
  }),
  createdByFk: foreignKey({
    columns: [table.createdBy],
    foreignColumns: [users.id]
  })
}));

// Templates table
export const templates = pgTable('templates', {
  id: uuid('id').primaryKey().defaultRandom(),
  organizationId: uuid('organization_id').notNull(),
  name: varchar('name', { length: 255 }).notNull(),
  description: text('description'),
  thumbnail: varchar('thumbnail', { length: 500 }),
  zones: jsonb('zones').notNull().default([]),
  settings: jsonb('settings').notNull().default({}),
  isPublic: boolean('is_public').notNull().default(false),
  createdBy: uuid('created_by').notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow()
}, (table) => ({
  orgIdx: index('templates_organization_idx').on(table.organizationId),
  publicIdx: index('templates_public_idx').on(table.isPublic),
  createdByIdx: index('templates_created_by_idx').on(table.createdBy),
  orgFk: foreignKey({
    columns: [table.organizationId],
    foreignColumns: [organizations.id]
  }),
  createdByFk: foreignKey({
    columns: [table.createdBy],
    foreignColumns: [users.id]
  })
}));

// Playlists table
export const playlists = pgTable('playlists', {
  id: uuid('id').primaryKey().defaultRandom(),
  organizationId: uuid('organization_id').notNull(),
  name: varchar('name', { length: 255 }).notNull(),
  description: text('description'),
  items: jsonb('items').notNull().default([]),
  settings: jsonb('settings').notNull().default({}),
  isActive: boolean('is_active').notNull().default(true),
  createdBy: uuid('created_by').notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow()
}, (table) => ({
  orgIdx: index('playlists_organization_idx').on(table.organizationId),
  activeIdx: index('playlists_active_idx').on(table.isActive),
  createdByIdx: index('playlists_created_by_idx').on(table.createdBy),
  orgFk: foreignKey({
    columns: [table.organizationId],
    foreignColumns: [organizations.id]
  }),
  createdByFk: foreignKey({
    columns: [table.createdBy],
    foreignColumns: [users.id]
  })
}));

// Schedules table
export const schedules = pgTable('schedules', {
  id: uuid('id').primaryKey().defaultRandom(),
  organizationId: uuid('organization_id').notNull(),
  name: varchar('name', { length: 255 }).notNull(),
  playlistId: uuid('playlist_id').notNull(),
  deviceIds: jsonb('device_ids').notNull().default([]),
  startDate: timestamp('start_date').notNull(),
  endDate: timestamp('end_date'),
  timeSlots: jsonb('time_slots').notNull().default([]),
  priority: integer('priority').notNull().default(0),
  isActive: boolean('is_active').notNull().default(true),
  createdBy: uuid('created_by').notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow()
}, (table) => ({
  orgIdx: index('schedules_organization_idx').on(table.organizationId),
  playlistIdx: index('schedules_playlist_idx').on(table.playlistId),
  activeIdx: index('schedules_active_idx').on(table.isActive),
  dateIdx: index('schedules_date_idx').on(table.startDate, table.endDate),
  createdByIdx: index('schedules_created_by_idx').on(table.createdBy),
  orgFk: foreignKey({
    columns: [table.organizationId],
    foreignColumns: [organizations.id]
  }),
  playlistFk: foreignKey({
    columns: [table.playlistId],
    foreignColumns: [playlists.id]
  }),
  createdByFk: foreignKey({
    columns: [table.createdBy],
    foreignColumns: [users.id]
  })
}));

// Devices table
export const devices = pgTable('devices', {
  id: uuid('id').primaryKey().defaultRandom(),
  organizationId: uuid('organization_id').notNull(),
  name: varchar('name', { length: 255 }).notNull(),
  description: text('description'),
  type: varchar('type', { length: 50 }).notNull(),
  location: jsonb('location'),
  status: varchar('status', { length: 50 }).notNull().default('offline'),
  lastSeen: timestamp('last_seen'),
  version: varchar('version', { length: 50 }).notNull(),
  capabilities: jsonb('capabilities').notNull().default({}),
  settings: jsonb('settings').notNull().default({}),
  currentPlaylistId: uuid('current_playlist_id'),
  tags: jsonb('tags').notNull().default([]),
  createdBy: uuid('created_by').notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow()
}, (table) => ({
  orgIdx: index('devices_organization_idx').on(table.organizationId),
  statusIdx: index('devices_status_idx').on(table.status),
  typeIdx: index('devices_type_idx').on(table.type),
  lastSeenIdx: index('devices_last_seen_idx').on(table.lastSeen),
  playlistIdx: index('devices_playlist_idx').on(table.currentPlaylistId),
  createdByIdx: index('devices_created_by_idx').on(table.createdBy),
  orgFk: foreignKey({
    columns: [table.organizationId],
    foreignColumns: [organizations.id]
  }),
  playlistFk: foreignKey({
    columns: [table.currentPlaylistId],
    foreignColumns: [playlists.id]
  }),
  createdByFk: foreignKey({
    columns: [table.createdBy],
    foreignColumns: [users.id]
  })
}));

// Device commands table
export const deviceCommands = pgTable('device_commands', {
  id: uuid('id').primaryKey().defaultRandom(),
  deviceId: uuid('device_id').notNull(),
  type: varchar('type', { length: 50 }).notNull(),
  payload: jsonb('payload').notNull().default({}),
  status: varchar('status', { length: 50 }).notNull().default('pending'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  executedAt: timestamp('executed_at')
}, (table) => ({
  deviceIdx: index('device_commands_device_idx').on(table.deviceId),
  statusIdx: index('device_commands_status_idx').on(table.status),
  createdAtIdx: index('device_commands_created_at_idx').on(table.createdAt),
  deviceFk: foreignKey({
    columns: [table.deviceId],
    foreignColumns: [devices.id]
  })
}));

// Telemetry events table
export const telemetryEvents = pgTable('telemetry_events', {
  id: uuid('id').primaryKey().defaultRandom(),
  deviceId: uuid('device_id').notNull(),
  organizationId: uuid('organization_id').notNull(),
  type: varchar('type', { length: 50 }).notNull(),
  data: jsonb('data').notNull().default({}),
  timestamp: timestamp('timestamp').notNull().defaultNow()
}, (table) => ({
  deviceIdx: index('telemetry_events_device_idx').on(table.deviceId),
  orgIdx: index('telemetry_events_organization_idx').on(table.organizationId),
  typeIdx: index('telemetry_events_type_idx').on(table.type),
  timestampIdx: index('telemetry_events_timestamp_idx').on(table.timestamp),
  deviceFk: foreignKey({
    columns: [table.deviceId],
    foreignColumns: [devices.id]
  }),
  orgFk: foreignKey({
    columns: [table.organizationId],
    foreignColumns: [organizations.id]
  })
}));

// Analytics aggregations table
export const analyticsAggregations = pgTable('analytics_aggregations', {
  id: uuid('id').primaryKey().defaultRandom(),
  organizationId: uuid('organization_id').notNull(),
  deviceId: uuid('device_id'),
  assetId: uuid('asset_id'),
  metric: varchar('metric', { length: 100 }).notNull(),
  value: decimal('value', { precision: 15, scale: 2 }).notNull(),
  period: varchar('period', { length: 20 }).notNull(), // hourly, daily, weekly, monthly
  periodStart: timestamp('period_start').notNull(),
  periodEnd: timestamp('period_end').notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow()
}, (table) => ({
  orgIdx: index('analytics_aggregations_organization_idx').on(table.organizationId),
  deviceIdx: index('analytics_aggregations_device_idx').on(table.deviceId),
  assetIdx: index('analytics_aggregations_asset_idx').on(table.assetId),
  metricIdx: index('analytics_aggregations_metric_idx').on(table.metric),
  periodIdx: index('analytics_aggregations_period_idx').on(table.period, table.periodStart),
  orgFk: foreignKey({
    columns: [table.organizationId],
    foreignColumns: [organizations.id]
  }),
  deviceFk: foreignKey({
    columns: [table.deviceId],
    foreignColumns: [devices.id]
  }),
  assetFk: foreignKey({
    columns: [table.assetId],
    foreignColumns: [assets.id]
  })
}));

// API keys table
export const apiKeys = pgTable('api_keys', {
  id: uuid('id').primaryKey().defaultRandom(),
  organizationId: uuid('organization_id').notNull(),
  name: varchar('name', { length: 255 }).notNull(),
  keyHash: varchar('key_hash', { length: 255 }).notNull(),
  permissions: jsonb('permissions').notNull().default([]),
  lastUsedAt: timestamp('last_used_at'),
  expiresAt: timestamp('expires_at'),
  isActive: boolean('is_active').notNull().default(true),
  createdBy: uuid('created_by').notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow()
}, (table) => ({
  orgIdx: index('api_keys_organization_idx').on(table.organizationId),
  keyHashIdx: uniqueIndex('api_keys_key_hash_idx').on(table.keyHash),
  activeIdx: index('api_keys_active_idx').on(table.isActive),
  createdByIdx: index('api_keys_created_by_idx').on(table.createdBy),
  orgFk: foreignKey({
    columns: [table.organizationId],
    foreignColumns: [organizations.id]
  }),
  createdByFk: foreignKey({
    columns: [table.createdBy],
    foreignColumns: [users.id]
  })
}));

// Define relations
export const organizationsRelations = relations(organizations, ({ many }) => ({
  users: many(users),
  assets: many(assets),
  templates: many(templates),
  playlists: many(playlists),
  schedules: many(schedules),
  devices: many(devices),
  telemetryEvents: many(telemetryEvents),
  analyticsAggregations: many(analyticsAggregations),
  apiKeys: many(apiKeys)
}));

export const usersRelations = relations(users, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [users.organizationId],
    references: [organizations.id]
  }),
  oauthAccounts: many(oauthAccounts),
  createdAssets: many(assets, { relationName: 'createdAssets' }),
  createdTemplates: many(templates, { relationName: 'createdTemplates' }),
  createdPlaylists: many(playlists, { relationName: 'createdPlaylists' }),
  createdSchedules: many(schedules, { relationName: 'createdSchedules' }),
  createdDevices: many(devices, { relationName: 'createdDevices' }),
  createdApiKeys: many(apiKeys, { relationName: 'createdApiKeys' })
}));

export const oauthAccountsRelations = relations(oauthAccounts, ({ one }) => ({
  user: one(users, {
    fields: [oauthAccounts.userId],
    references: [users.id]
  })
}));

export const assetsRelations = relations(assets, ({ one }) => ({
  organization: one(organizations, {
    fields: [assets.organizationId],
    references: [organizations.id]
  }),
  createdBy: one(users, {
    fields: [assets.createdBy],
    references: [users.id]
  })
}));

export const templatesRelations = relations(templates, ({ one }) => ({
  organization: one(organizations, {
    fields: [templates.organizationId],
    references: [organizations.id]
  }),
  createdBy: one(users, {
    fields: [templates.createdBy],
    references: [users.id]
  })
}));

export const playlistsRelations = relations(playlists, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [playlists.organizationId],
    references: [organizations.id]
  }),
  createdBy: one(users, {
    fields: [playlists.createdBy],
    references: [users.id]
  }),
  schedules: many(schedules),
  devices: many(devices)
}));

export const schedulesRelations = relations(schedules, ({ one }) => ({
  organization: one(organizations, {
    fields: [schedules.organizationId],
    references: [organizations.id]
  }),
  playlist: one(playlists, {
    fields: [schedules.playlistId],
    references: [playlists.id]
  }),
  createdBy: one(users, {
    fields: [schedules.createdBy],
    references: [users.id]
  })
}));

export const devicesRelations = relations(devices, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [devices.organizationId],
    references: [organizations.id]
  }),
  currentPlaylist: one(playlists, {
    fields: [devices.currentPlaylistId],
    references: [playlists.id]
  }),
  createdBy: one(users, {
    fields: [devices.createdBy],
    references: [users.id]
  }),
  commands: many(deviceCommands),
  telemetryEvents: many(telemetryEvents),
  analyticsAggregations: many(analyticsAggregations)
}));

export const deviceCommandsRelations = relations(deviceCommands, ({ one }) => ({
  device: one(devices, {
    fields: [deviceCommands.deviceId],
    references: [devices.id]
  })
}));

export const telemetryEventsRelations = relations(telemetryEvents, ({ one }) => ({
  device: one(devices, {
    fields: [telemetryEvents.deviceId],
    references: [devices.id]
  }),
  organization: one(organizations, {
    fields: [telemetryEvents.organizationId],
    references: [organizations.id]
  })
}));

export const analyticsAggregationsRelations = relations(analyticsAggregations, ({ one }) => ({
  organization: one(organizations, {
    fields: [analyticsAggregations.organizationId],
    references: [organizations.id]
  }),
  device: one(devices, {
    fields: [analyticsAggregations.deviceId],
    references: [devices.id]
  }),
  asset: one(assets, {
    fields: [analyticsAggregations.assetId],
    references: [assets.id]
  })
}));

export const apiKeysRelations = relations(apiKeys, ({ one }) => ({
  organization: one(organizations, {
    fields: [apiKeys.organizationId],
    references: [organizations.id]
  }),
  createdBy: one(users, {
    fields: [apiKeys.createdBy],
    references: [users.id]
  })
}));