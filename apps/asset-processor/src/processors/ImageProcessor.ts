import sharp from 'sharp';
import path from 'path';
import fs from 'fs-extra';
import { AssetMetadata } from '@signedge/shared';
import { logger } from '../utils/logger';

export interface ImageProcessingResult {
  metadata: AssetMetadata;
  thumbnailUrl?: string;
  optimizedUrl?: string;
}

export class ImageProcessor {
  private readonly uploadPath: string;
  private readonly cdnUrl: string;
  private readonly thumbnailSizes = [
    { width: 150, height: 150, suffix: 'thumb' },
    { width: 300, height: 300, suffix: 'medium' },
    { width: 800, height: 600, suffix: 'large' }
  ];

  constructor() {
    this.uploadPath = process.env.UPLOAD_PATH || './uploads';
    this.cdnUrl = process.env.CDN_URL || 'http://localhost:3001/uploads';
  }

  async process(filePath: string, mimeType: string): Promise<ImageProcessingResult> {
    try {
      logger.info(`Processing image: ${filePath}`);

      // Get image metadata
      const image = sharp(filePath);
      const metadata = await image.metadata();

      // Extract EXIF data if available
      const exifData = metadata.exif ? await this.extractExifData(metadata.exif) : {};

      // Generate thumbnails
      const thumbnails = await this.generateThumbnails(filePath, path.basename(filePath, path.extname(filePath)));

      // Optimize the original image if needed
      const optimizedPath = await this.optimizeImage(filePath, mimeType);

      const result: ImageProcessingResult = {
        metadata: {
          width: metadata.width,
          height: metadata.height,
          format: metadata.format,
          colorSpace: metadata.space,
          hasAlpha: metadata.hasAlpha,
          density: metadata.density,
          ...exifData,
          thumbnails: thumbnails.map(thumb => ({
            width: thumb.width,
            height: thumb.height,
            url: thumb.url
          }))
        },
        thumbnailUrl: thumbnails.find(t => t.suffix === 'thumb')?.url,
        optimizedUrl: optimizedPath ? this.getFileUrl(optimizedPath) : undefined
      };

      logger.info(`Successfully processed image: ${filePath}`, result.metadata);
      return result;
    } catch (error) {
      logger.error(`Failed to process image: ${filePath}`, error);
      throw error;
    }
  }

  private async generateThumbnails(filePath: string, baseName: string): Promise<Array<{ width: number; height: number; suffix: string; url: string }>> {
    const thumbnails = [];
    const fileDir = path.dirname(filePath);

    for (const size of this.thumbnailSizes) {
      try {
        const thumbnailName = `${baseName}_${size.suffix}.webp`;
        const thumbnailPath = path.join(fileDir, thumbnailName);

        await sharp(filePath)
          .resize(size.width, size.height, {
            fit: 'cover',
            position: 'center'
          })
          .webp({ quality: 85 })
          .toFile(thumbnailPath);

        thumbnails.push({
          width: size.width,
          height: size.height,
          suffix: size.suffix,
          url: this.getFileUrl(thumbnailPath)
        });

        logger.debug(`Generated thumbnail: ${thumbnailPath}`);
      } catch (error) {
        logger.error(`Failed to generate thumbnail ${size.suffix}:`, error);
      }
    }

    return thumbnails;
  }

  private async optimizeImage(filePath: string, mimeType: string): Promise<string | null> {
    try {
      const fileExt = path.extname(filePath);
      const baseName = path.basename(filePath, fileExt);
      const fileDir = path.dirname(filePath);
      
      // Only optimize if it's not already optimized
      if (mimeType === 'image/webp' || mimeType === 'image/avif') {
        return null;
      }

      const optimizedName = `${baseName}_optimized.webp`;
      const optimizedPath = path.join(fileDir, optimizedName);

      const image = sharp(filePath);
      const metadata = await image.metadata();

      // Determine if we need to resize
      const maxWidth = 1920;
      const maxHeight = 1080;
      let resizeOptions: sharp.ResizeOptions | undefined;

      if (metadata.width && metadata.height) {
        if (metadata.width > maxWidth || metadata.height > maxHeight) {
          resizeOptions = {
            width: maxWidth,
            height: maxHeight,
            fit: 'inside',
            withoutEnlargement: true
          };
        }
      }

      let pipeline = image;
      if (resizeOptions) {
        pipeline = pipeline.resize(resizeOptions);
      }

      await pipeline
        .webp({ quality: 90 })
        .toFile(optimizedPath);

      logger.debug(`Optimized image: ${optimizedPath}`);
      return optimizedPath;
    } catch (error) {
      logger.error(`Failed to optimize image: ${filePath}`, error);
      return null;
    }
  }

  private async extractExifData(exifBuffer: Buffer): Promise<Record<string, any>> {
    try {
      // Basic EXIF extraction - in a real implementation, you might use a library like 'exif-parser'
      return {
        hasExif: true,
        exifSize: exifBuffer.length
      };
    } catch (error) {
      logger.error('Failed to extract EXIF data:', error);
      return {};
    }
  }

  private getFileUrl(filePath: string): string {
    const relativePath = path.relative(this.uploadPath, filePath);
    return `${this.cdnUrl}/${relativePath.replace(/\\/g, '/')}`;
  }
}