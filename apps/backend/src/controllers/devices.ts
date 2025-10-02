import { Response } from 'express';
import { db } from '../config/database';
import { devices, deviceCommands, telemetryEvents } from '../models/schema';
import { eq, and, desc, ilike, gte } from 'drizzle-orm';
import { AuthenticatedRequest } from '../middleware/auth';
import { AppError, asyncHandler } from '../middleware/error';
import { 
  CreateDeviceInput, 
  UpdateDeviceInput, 
  QueryInput, 
  DeviceType, 
  DeviceStatus, 
  DeviceCommandType,
  DeviceCommandInput,
  TelemetryEventInput
} from '@signedge/shared';

export const getDevices = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    throw new AppError('Authentication required', 401);
  }

  const {
    page = 1,
    limit = 20,
    sortBy = 'createdAt',
    sortOrder = 'desc',
    search,
    type,
    status
  }: QueryInput = req.query as any;

  // Build where conditions
  const conditions = [eq(devices.organizationId, req.user.organizationId)];

  if (search) {
    conditions.push(ilike(devices.name, `%${search}%`));
  }

  if (type) {
    conditions.push(eq(devices.type, type));
  }

  if (status) {
    conditions.push(eq(devices.status, status));
  }

  const offset = (page - 1) * limit;

  // Get devices with pagination
  const deviceList = await db
    .select()
    .from(devices)
    .where(and(...conditions))
    .orderBy(sortOrder === 'desc' ? desc(devices[sortBy as keyof typeof devices]) : devices[sortBy as keyof typeof devices])
    .limit(limit)
    .offset(offset);

  // Get total count
  const totalResult = await db
    .select({ count: devices.id })
    .from(devices)
    .where(and(...conditions));

  const total = totalResult.length;
  const totalPages = Math.ceil(total / limit);

  res.json({
    success: true,
    data: deviceList,
    pagination: {
      page,
      limit,
      total,
      totalPages
    }
  });
});

export const getDevice = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    throw new AppError('Authentication required', 401);
  }

  const { id } = req.params;

  const device = await db
    .select()
    .from(devices)
    .where(and(
      eq(devices.id, id),
      eq(devices.organizationId, req.user.organizationId)
    ))
    .limit(1);

  if (device.length === 0) {
    throw new AppError('Device not found', 404);
  }

  res.json({
    success: true,
    data: device[0]
  });
});

export const createDevice = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    throw new AppError('Authentication required', 401);
  }

  const deviceData: CreateDeviceInput = req.body;

  const [newDevice] = await db
    .insert(devices)
    .values({
      organizationId: req.user.organizationId,
      name: deviceData.name,
      description: deviceData.description,
      type: deviceData.type,
      location: deviceData.location,
      version: '1.0.0', // Default version
      capabilities: deviceData.capabilities,
      settings: deviceData.settings,
      tags: deviceData.tags || [],
      status: DeviceStatus.OFFLINE,
      createdBy: req.user.id
    })
    .returning();

  res.status(201).json({
    success: true,
    data: newDevice
  });
});

export const updateDevice = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    throw new AppError('Authentication required', 401);
  }

  const { id } = req.params;
  const updateData: UpdateDeviceInput = req.body;

  // Check if device exists and belongs to user's organization
  const existingDevice = await db
    .select()
    .from(devices)
    .where(and(
      eq(devices.id, id),
      eq(devices.organizationId, req.user.organizationId)
    ))
    .limit(1);

  if (existingDevice.length === 0) {
    throw new AppError('Device not found', 404);
  }

  const [updatedDevice] = await db
    .update(devices)
    .set({
      ...updateData,
      updatedAt: new Date()
    })
    .where(eq(devices.id, id))
    .returning();

  res.json({
    success: true,
    data: updatedDevice
  });
});

export const deleteDevice = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    throw new AppError('Authentication required', 401);
  }

  const { id } = req.params;

  // Check if device exists and belongs to user's organization
  const existingDevice = await db
    .select()
    .from(devices)
    .where(and(
      eq(devices.id, id),
      eq(devices.organizationId, req.user.organizationId)
    ))
    .limit(1);

  if (existingDevice.length === 0) {
    throw new AppError('Device not found', 404);
  }

  // Delete device
  await db
    .delete(devices)
    .where(eq(devices.id, id));

  res.json({
    success: true,
    message: 'Device deleted successfully'
  });
});

export const sendCommand = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    throw new AppError('Authentication required', 401);
  }

  const { id } = req.params;
  const commandData: DeviceCommandInput = req.body;

  // Check if device exists and belongs to user's organization
  const existingDevice = await db
    .select()
    .from(devices)
    .where(and(
      eq(devices.id, id),
      eq(devices.organizationId, req.user.organizationId)
    ))
    .limit(1);

  if (existingDevice.length === 0) {
    throw new AppError('Device not found', 404);
  }

  // Create device command
  const [command] = await db
    .insert(deviceCommands)
    .values({
      deviceId: id,
      type: commandData.type,
      payload: commandData.payload,
      status: 'pending'
    })
    .returning();

  // TODO: Send command to device via WebSocket

  res.status(201).json({
    success: true,
    data: command
  });
});

export const getDeviceCommands = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    throw new AppError('Authentication required', 401);
  }

  const { id } = req.params;
  const { page = 1, limit = 20 } = req.query as any;

  // Check if device exists and belongs to user's organization
  const existingDevice = await db
    .select()
    .from(devices)
    .where(and(
      eq(devices.id, id),
      eq(devices.organizationId, req.user.organizationId)
    ))
    .limit(1);

  if (existingDevice.length === 0) {
    throw new AppError('Device not found', 404);
  }

  const offset = (page - 1) * limit;

  // Get device commands
  const commands = await db
    .select()
    .from(deviceCommands)
    .where(eq(deviceCommands.deviceId, id))
    .orderBy(desc(deviceCommands.createdAt))
    .limit(limit)
    .offset(offset);

  res.json({
    success: true,
    data: commands
  });
});

export const getDeviceTelemetry = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    throw new AppError('Authentication required', 401);
  }

  const { id } = req.params;
  const { page = 1, limit = 50, hours = 24 } = req.query as any;

  // Check if device exists and belongs to user's organization
  const existingDevice = await db
    .select()
    .from(devices)
    .where(and(
      eq(devices.id, id),
      eq(devices.organizationId, req.user.organizationId)
    ))
    .limit(1);

  if (existingDevice.length === 0) {
    throw new AppError('Device not found', 404);
  }

  const offset = (page - 1) * limit;
  const since = new Date(Date.now() - hours * 60 * 60 * 1000);

  // Get telemetry events
  const events = await db
    .select()
    .from(telemetryEvents)
    .where(and(
      eq(telemetryEvents.deviceId, id),
      gte(telemetryEvents.timestamp, since)
    ))
    .orderBy(desc(telemetryEvents.timestamp))
    .limit(limit)
    .offset(offset);

  res.json({
    success: true,
    data: events
  });
});

export const updateDeviceStatus = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    throw new AppError('Authentication required', 401);
  }

  const { id } = req.params;
  const { status } = req.body;

  // Check if device exists and belongs to user's organization
  const existingDevice = await db
    .select()
    .from(devices)
    .where(and(
      eq(devices.id, id),
      eq(devices.organizationId, req.user.organizationId)
    ))
    .limit(1);

  if (existingDevice.length === 0) {
    throw new AppError('Device not found', 404);
  }

  // Update device status
  const [updatedDevice] = await db
    .update(devices)
    .set({
      status,
      lastSeen: new Date(),
      updatedAt: new Date()
    })
    .where(eq(devices.id, id))
    .returning();

  res.json({
    success: true,
    data: updatedDevice
  });
});

export const getDeviceTypes = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  res.json({
    success: true,
    data: Object.values(DeviceType)
  });
});

export const getDeviceStatuses = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  res.json({
    success: true,
    data: Object.values(DeviceStatus)
  });
});

export const getCommandTypes = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  res.json({
    success: true,
    data: Object.values(DeviceCommandType)
  });
});