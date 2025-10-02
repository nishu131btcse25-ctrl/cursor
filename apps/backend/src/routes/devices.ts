import { Router } from 'express';
import {
  getDevices,
  getDevice,
  createDevice,
  updateDevice,
  deleteDevice,
  sendCommand,
  getDeviceCommands,
  getDeviceTelemetry,
  updateDeviceStatus,
  getDeviceTypes,
  getDeviceStatuses,
  getCommandTypes
} from '../controllers/devices';
import { authenticate, authorize } from '../middleware/auth';
import { validateBody, validateQuery } from '../middleware/validation';
import { CreateDeviceSchema, UpdateDeviceSchema, QuerySchema, DeviceCommandSchema } from '@signedge/shared';
import { z } from 'zod';

const router = Router();

// All routes require authentication
router.use(authenticate);

// Parameter validation schema
const DeviceParamsSchema = z.object({
  id: z.string().uuid()
});

const UpdateStatusSchema = z.object({
  status: z.enum(['online', 'offline', 'maintenance', 'error'])
});

// Get all devices
router.get('/', 
  authorize('device', 'read'),
  validateQuery(QuerySchema),
  getDevices
);

// Get device types, statuses, and command types
router.get('/types', getDeviceTypes);
router.get('/statuses', getDeviceStatuses);
router.get('/command-types', getCommandTypes);

// Get single device
router.get('/:id',
  authorize('device', 'read'),
  getDevice
);

// Create device
router.post('/',
  authorize('device', 'create'),
  validateBody(CreateDeviceSchema),
  createDevice
);

// Update device
router.put('/:id',
  authorize('device', 'update'),
  validateBody(UpdateDeviceSchema),
  updateDevice
);

// Update device status
router.patch('/:id/status',
  authorize('device', 'update'),
  validateBody(UpdateStatusSchema),
  updateDeviceStatus
);

// Delete device
router.delete('/:id',
  authorize('device', 'delete'),
  deleteDevice
);

// Send command to device
router.post('/:id/commands',
  authorize('device', 'update'),
  validateBody(DeviceCommandSchema),
  sendCommand
);

// Get device commands
router.get('/:id/commands',
  authorize('device', 'read'),
  getDeviceCommands
);

// Get device telemetry
router.get('/:id/telemetry',
  authorize('device', 'read'),
  getDeviceTelemetry
);

export default router;