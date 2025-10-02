import { Response } from 'express';
import { db } from '../config/database';
import { assets } from '../models/schema';
import { eq, and, desc, ilike, inArray } from 'drizzle-orm';
import { AuthenticatedRequest } from '../middleware/auth';
import { AppError, asyncHandler } from '../middleware/error';
import { CreateAssetInput, UpdateAssetInput, QueryInput, AssetType, AssetStatus, filterByPermissions } from '@signedge/shared';
import { getFileInfo, deleteFile } from '../middleware/upload';
import path from 'path';

export const getAssets = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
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
    status,
    tags
  }: QueryInput = req.query as any;

  // Build where conditions
  const conditions = [eq(assets.organizationId, req.user.organizationId)];

  if (search) {
    conditions.push(ilike(assets.name, `%${search}%`));
  }

  if (type) {
    conditions.push(eq(assets.type, type));
  }

  if (status) {
    conditions.push(eq(assets.status, status));
  }

  if (tags && tags.length > 0) {
    // This would need a more complex query for JSONB array contains
    // For now, we'll skip tag filtering
  }

  const offset = (page - 1) * limit;

  // Get assets with pagination
  const assetList = await db
    .select()
    .from(assets)
    .where(and(...conditions))
    .orderBy(sortOrder === 'desc' ? desc(assets[sortBy as keyof typeof assets]) : assets[sortBy as keyof typeof assets])
    .limit(limit)
    .offset(offset);

  // Get total count
  const totalResult = await db
    .select({ count: assets.id })
    .from(assets)
    .where(and(...conditions));

  const total = totalResult.length;
  const totalPages = Math.ceil(total / limit);

  res.json({
    success: true,
    data: assetList,
    pagination: {
      page,
      limit,
      total,
      totalPages
    }
  });
});

export const getAsset = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    throw new AppError('Authentication required', 401);
  }

  const { id } = req.params;

  const asset = await db
    .select()
    .from(assets)
    .where(and(
      eq(assets.id, id),
      eq(assets.organizationId, req.user.organizationId)
    ))
    .limit(1);

  if (asset.length === 0) {
    throw new AppError('Asset not found', 404);
  }

  res.json({
    success: true,
    data: asset[0]
  });
});

export const createAsset = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    throw new AppError('Authentication required', 401);
  }

  const file = req.file;
  if (!file) {
    throw new AppError('File is required', 400);
  }

  const { name, description, tags }: CreateAssetInput = req.body;
  const fileInfo = getFileInfo(file);

  // Determine asset type from MIME type
  let assetType: AssetType;
  if (file.mimetype.startsWith('image/')) {
    assetType = AssetType.IMAGE;
  } else if (file.mimetype.startsWith('video/')) {
    assetType = AssetType.VIDEO;
  } else if (file.mimetype.startsWith('audio/')) {
    assetType = AssetType.AUDIO;
  } else if (file.mimetype.includes('pdf')) {
    assetType = AssetType.DOCUMENT;
  } else {
    assetType = AssetType.DOCUMENT;
  }

  const [newAsset] = await db
    .insert(assets)
    .values({
      organizationId: req.user.organizationId,
      name: name || fileInfo.originalName,
      description,
      type: assetType,
      mimeType: fileInfo.mimeType,
      size: fileInfo.size,
      url: fileInfo.url,
      metadata: {},
      tags: tags || [],
      status: AssetStatus.READY,
      createdBy: req.user.id
    })
    .returning();

  res.status(201).json({
    success: true,
    data: newAsset
  });
});

export const updateAsset = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    throw new AppError('Authentication required', 401);
  }

  const { id } = req.params;
  const { name, description, tags }: UpdateAssetInput = req.body;

  // Check if asset exists and belongs to user's organization
  const existingAsset = await db
    .select()
    .from(assets)
    .where(and(
      eq(assets.id, id),
      eq(assets.organizationId, req.user.organizationId)
    ))
    .limit(1);

  if (existingAsset.length === 0) {
    throw new AppError('Asset not found', 404);
  }

  const [updatedAsset] = await db
    .update(assets)
    .set({
      name: name || existingAsset[0].name,
      description: description || existingAsset[0].description,
      tags: tags || existingAsset[0].tags,
      updatedAt: new Date()
    })
    .where(eq(assets.id, id))
    .returning();

  res.json({
    success: true,
    data: updatedAsset
  });
});

export const deleteAsset = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    throw new AppError('Authentication required', 401);
  }

  const { id } = req.params;

  // Check if asset exists and belongs to user's organization
  const existingAsset = await db
    .select()
    .from(assets)
    .where(and(
      eq(assets.id, id),
      eq(assets.organizationId, req.user.organizationId)
    ))
    .limit(1);

  if (existingAsset.length === 0) {
    throw new AppError('Asset not found', 404);
  }

  const asset = existingAsset[0];

  // Delete the physical file
  try {
    const filePath = asset.url.replace(process.env.CDN_URL || 'http://localhost:3001/uploads', './uploads');
    await deleteFile(filePath);
  } catch (error) {
    console.error('Error deleting file:', error);
    // Continue with database deletion even if file deletion fails
  }

  // Delete from database
  await db
    .delete(assets)
    .where(eq(assets.id, id));

  res.json({
    success: true,
    message: 'Asset deleted successfully'
  });
});

export const uploadAsset = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    throw new AppError('Authentication required', 401);
  }

  const files = req.files as Express.Multer.File[];
  if (!files || files.length === 0) {
    throw new AppError('No files uploaded', 400);
  }

  const uploadedAssets = [];

  for (const file of files) {
    const fileInfo = getFileInfo(file);

    // Determine asset type from MIME type
    let assetType: AssetType;
    if (file.mimetype.startsWith('image/')) {
      assetType = AssetType.IMAGE;
    } else if (file.mimetype.startsWith('video/')) {
      assetType = AssetType.VIDEO;
    } else if (file.mimetype.startsWith('audio/')) {
      assetType = AssetType.AUDIO;
    } else if (file.mimetype.includes('pdf')) {
      assetType = AssetType.DOCUMENT;
    } else {
      assetType = AssetType.DOCUMENT;
    }

    const [newAsset] = await db
      .insert(assets)
      .values({
        organizationId: req.user.organizationId,
        name: fileInfo.originalName,
        type: assetType,
        mimeType: fileInfo.mimeType,
        size: fileInfo.size,
        url: fileInfo.url,
        metadata: {},
        tags: [],
        status: AssetStatus.PROCESSING, // Will be updated by processing worker
        createdBy: req.user.id
      })
      .returning();

    uploadedAssets.push(newAsset);
  }

  res.status(201).json({
    success: true,
    data: uploadedAssets
  });
});

export const getAssetTypes = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  res.json({
    success: true,
    data: Object.values(AssetType)
  });
});

export const getAssetStatuses = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  res.json({
    success: true,
    data: Object.values(AssetStatus)
  });
});