import { Router } from 'express';
import {
  getAssets,
  getAsset,
  createAsset,
  updateAsset,
  deleteAsset,
  uploadAsset,
  getAssetTypes,
  getAssetStatuses
} from '../controllers/assets';
import { authenticate, authorize } from '../middleware/auth';
import { validateBody, validateQuery } from '../middleware/validation';
import { uploadSingle, uploadMultiple } from '../middleware/upload';
import { uploadRateLimit } from '../middleware/rateLimit';
import { CreateAssetSchema, UpdateAssetSchema, QuerySchema } from '@signedge/shared';
import { z } from 'zod';

const router = Router();

// All routes require authentication
router.use(authenticate);

// Parameter validation schema
const AssetParamsSchema = z.object({
  id: z.string().uuid()
});

// Get all assets
router.get('/', 
  authorize('asset', 'read'),
  validateQuery(QuerySchema),
  getAssets
);

// Get asset types and statuses
router.get('/types', getAssetTypes);
router.get('/statuses', getAssetStatuses);

// Upload multiple assets
router.post('/upload',
  authorize('asset', 'create'),
  uploadRateLimit,
  uploadMultiple('files'),
  uploadAsset
);

// Get single asset
router.get('/:id',
  authorize('asset', 'read'),
  getAsset
);

// Create asset with file upload
router.post('/',
  authorize('asset', 'create'),
  uploadRateLimit,
  uploadSingle('file'),
  validateBody(CreateAssetSchema),
  createAsset
);

// Update asset
router.put('/:id',
  authorize('asset', 'update'),
  validateBody(UpdateAssetSchema),
  updateAsset
);

// Delete asset
router.delete('/:id',
  authorize('asset', 'delete'),
  deleteAsset
);

export default router;