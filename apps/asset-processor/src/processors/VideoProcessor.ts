import ffmpeg from 'fluent-ffmpeg';
import path from 'path';
import fs from 'fs-extra';
import { AssetMetadata } from '@signedge/shared';
import { logger } from '../utils/logger';

export interface VideoProcessingResult {
  metadata: AssetMetadata;
  thumbnailUrl?: string;
  previewUrl?: string;
  optimizedUrl?: string;
}

export class VideoProcessor {
  private readonly uploadPath: string;
  private readonly cdnUrl: string;
  private readonly tempDir: string;

  constructor() {
    this.uploadPath = process.env.UPLOAD_PATH || './uploads';
    this.cdnUrl = process.env.CDN_URL || 'http://localhost:3001/uploads';
    this.tempDir = process.env.FFMPEG_TEMP_DIR || './temp';
    
    // Ensure temp directory exists
    fs.ensureDirSync(this.tempDir);

    // Set FFmpeg path if specified
    const ffmpegPath = process.env.FFMPEG_PATH;
    if (ffmpegPath) {
      ffmpeg.setFfmpegPath(ffmpegPath);
    }
  }

  async process(filePath: string, mimeType: string): Promise<VideoProcessingResult> {
    try {
      logger.info(`Processing video: ${filePath}`);

      // Get video metadata
      const metadata = await this.getVideoMetadata(filePath);

      // Generate thumbnail
      const thumbnailUrl = await this.generateThumbnail(filePath, path.basename(filePath, path.extname(filePath)));

      // Generate preview (short clip)
      const previewUrl = await this.generatePreview(filePath, path.basename(filePath, path.extname(filePath)));

      // Optimize video if needed
      const optimizedUrl = await this.optimizeVideo(filePath, mimeType, metadata);

      const result: VideoProcessingResult = {
        metadata,
        thumbnailUrl,
        previewUrl,
        optimizedUrl
      };

      logger.info(`Successfully processed video: ${filePath}`, result.metadata);
      return result;
    } catch (error) {
      logger.error(`Failed to process video: ${filePath}`, error);
      throw error;
    }
  }

  private async getVideoMetadata(filePath: string): Promise<AssetMetadata> {
    return new Promise((resolve, reject) => {
      ffmpeg.ffprobe(filePath, (err, metadata) => {
        if (err) {
          reject(err);
          return;
        }

        const videoStream = metadata.streams.find(stream => stream.codec_type === 'video');
        const audioStream = metadata.streams.find(stream => stream.codec_type === 'audio');

        const result: AssetMetadata = {
          duration: metadata.format.duration,
          bitrate: metadata.format.bit_rate,
          format: metadata.format.format_name,
          size: metadata.format.size,
          width: videoStream?.width,
          height: videoStream?.height,
          fps: videoStream?.r_frame_rate ? this.parseFrameRate(videoStream.r_frame_rate) : undefined,
          codec: videoStream?.codec_name,
          pixelFormat: videoStream?.pix_fmt,
          hasAudio: !!audioStream,
          audioCodec: audioStream?.codec_name,
          audioChannels: audioStream?.channels,
          audioSampleRate: audioStream?.sample_rate,
          streams: metadata.streams.length
        };

        resolve(result);
      });
    });
  }

  private async generateThumbnail(filePath: string, baseName: string): Promise<string> {
    return new Promise((resolve, reject) => {
      const fileDir = path.dirname(filePath);
      const thumbnailName = `${baseName}_thumb.jpg`;
      const thumbnailPath = path.join(fileDir, thumbnailName);

      ffmpeg(filePath)
        .screenshots({
          count: 1,
          folder: fileDir,
          filename: thumbnailName,
          timemarks: ['10%'] // Take screenshot at 10% of video duration
        })
        .on('end', () => {
          logger.debug(`Generated video thumbnail: ${thumbnailPath}`);
          resolve(this.getFileUrl(thumbnailPath));
        })
        .on('error', (err) => {
          logger.error(`Failed to generate video thumbnail: ${err.message}`);
          reject(err);
        });
    });
  }

  private async generatePreview(filePath: string, baseName: string): Promise<string | undefined> {
    try {
      const fileDir = path.dirname(filePath);
      const previewName = `${baseName}_preview.mp4`;
      const previewPath = path.join(fileDir, previewName);

      return new Promise((resolve, reject) => {
        ffmpeg(filePath)
          .seekInput(5) // Start at 5 seconds
          .duration(10) // 10 second preview
          .size('640x360') // Smaller resolution for preview
          .videoBitrate('500k')
          .audioBitrate('64k')
          .format('mp4')
          .output(previewPath)
          .on('end', () => {
            logger.debug(`Generated video preview: ${previewPath}`);
            resolve(this.getFileUrl(previewPath));
          })
          .on('error', (err) => {
            logger.error(`Failed to generate video preview: ${err.message}`);
            resolve(undefined); // Preview is optional
          })
          .run();
      });
    } catch (error) {
      logger.error('Failed to generate video preview:', error);
      return undefined;
    }
  }

  private async optimizeVideo(filePath: string, mimeType: string, metadata: AssetMetadata): Promise<string | undefined> {
    try {
      // Skip optimization for already optimized formats or small files
      if (mimeType === 'video/mp4' && metadata.bitrate && metadata.bitrate < 2000000) {
        return undefined;
      }

      const fileDir = path.dirname(filePath);
      const baseName = path.basename(filePath, path.extname(filePath));
      const optimizedName = `${baseName}_optimized.mp4`;
      const optimizedPath = path.join(fileDir, optimizedName);

      return new Promise((resolve, reject) => {
        let command = ffmpeg(filePath)
          .format('mp4')
          .videoCodec('libx264')
          .audioCodec('aac')
          .addOptions([
            '-preset fast',
            '-crf 23',
            '-movflags +faststart' // Enable progressive download
          ]);

        // Resize if video is too large
        if (metadata.width && metadata.height) {
          if (metadata.width > 1920 || metadata.height > 1080) {
            command = command.size('1920x1080');
          }
        }

        command
          .output(optimizedPath)
          .on('progress', (progress) => {
            logger.debug(`Video optimization progress: ${progress.percent}%`);
          })
          .on('end', () => {
            logger.debug(`Optimized video: ${optimizedPath}`);
            resolve(this.getFileUrl(optimizedPath));
          })
          .on('error', (err) => {
            logger.error(`Failed to optimize video: ${err.message}`);
            resolve(undefined); // Optimization is optional
          })
          .run();
      });
    } catch (error) {
      logger.error('Failed to optimize video:', error);
      return undefined;
    }
  }

  private parseFrameRate(frameRate: string): number | undefined {
    try {
      const parts = frameRate.split('/');
      if (parts.length === 2) {
        return parseFloat(parts[0]) / parseFloat(parts[1]);
      }
      return parseFloat(frameRate);
    } catch {
      return undefined;
    }
  }

  private getFileUrl(filePath: string): string {
    const relativePath = path.relative(this.uploadPath, filePath);
    return `${this.cdnUrl}/${relativePath.replace(/\\/g, '/')}`;
  }
}