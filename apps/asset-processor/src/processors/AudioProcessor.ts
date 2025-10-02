import ffmpeg from 'fluent-ffmpeg';
import path from 'path';
import fs from 'fs-extra';
import { AssetMetadata } from '@signedge/shared';
import { logger } from '../utils/logger';

export interface AudioProcessingResult {
  metadata: AssetMetadata;
  waveformUrl?: string;
  optimizedUrl?: string;
}

export class AudioProcessor {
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

  async process(filePath: string, mimeType: string): Promise<AudioProcessingResult> {
    try {
      logger.info(`Processing audio: ${filePath}`);

      // Get audio metadata
      const metadata = await this.getAudioMetadata(filePath);

      // Generate waveform visualization
      const waveformUrl = await this.generateWaveform(filePath, path.basename(filePath, path.extname(filePath)));

      // Optimize audio if needed
      const optimizedUrl = await this.optimizeAudio(filePath, mimeType, metadata);

      const result: AudioProcessingResult = {
        metadata,
        waveformUrl,
        optimizedUrl
      };

      logger.info(`Successfully processed audio: ${filePath}`, result.metadata);
      return result;
    } catch (error) {
      logger.error(`Failed to process audio: ${filePath}`, error);
      throw error;
    }
  }

  private async getAudioMetadata(filePath: string): Promise<AssetMetadata> {
    return new Promise((resolve, reject) => {
      ffmpeg.ffprobe(filePath, (err, metadata) => {
        if (err) {
          reject(err);
          return;
        }

        const audioStream = metadata.streams.find(stream => stream.codec_type === 'audio');

        const result: AssetMetadata = {
          duration: metadata.format.duration,
          bitrate: metadata.format.bit_rate,
          format: metadata.format.format_name,
          size: metadata.format.size,
          codec: audioStream?.codec_name,
          audioChannels: audioStream?.channels,
          audioSampleRate: audioStream?.sample_rate,
          audioBitDepth: audioStream?.bits_per_sample,
          streams: metadata.streams.length,
          tags: metadata.format.tags || {}
        };

        resolve(result);
      });
    });
  }

  private async generateWaveform(filePath: string, baseName: string): Promise<string | undefined> {
    try {
      const fileDir = path.dirname(filePath);
      const waveformName = `${baseName}_waveform.png`;
      const waveformPath = path.join(fileDir, waveformName);

      return new Promise((resolve, reject) => {
        ffmpeg(filePath)
          .addOptions([
            '-filter_complex',
            'showwavespic=s=800x200:colors=0x3b82f6'
          ])
          .format('png')
          .output(waveformPath)
          .on('end', () => {
            logger.debug(`Generated audio waveform: ${waveformPath}`);
            resolve(this.getFileUrl(waveformPath));
          })
          .on('error', (err) => {
            logger.error(`Failed to generate audio waveform: ${err.message}`);
            resolve(undefined); // Waveform is optional
          })
          .run();
      });
    } catch (error) {
      logger.error('Failed to generate audio waveform:', error);
      return undefined;
    }
  }

  private async optimizeAudio(filePath: string, mimeType: string, metadata: AssetMetadata): Promise<string | undefined> {
    try {
      // Skip optimization for already optimized formats or low bitrate files
      if ((mimeType === 'audio/mpeg' || mimeType === 'audio/mp4') && metadata.bitrate && metadata.bitrate < 192000) {
        return undefined;
      }

      const fileDir = path.dirname(filePath);
      const baseName = path.basename(filePath, path.extname(filePath));
      const optimizedName = `${baseName}_optimized.mp3`;
      const optimizedPath = path.join(fileDir, optimizedName);

      return new Promise((resolve, reject) => {
        ffmpeg(filePath)
          .format('mp3')
          .audioCodec('libmp3lame')
          .audioBitrate('192k')
          .audioChannels(2) // Stereo
          .audioFrequency(44100) // Standard sample rate
          .output(optimizedPath)
          .on('progress', (progress) => {
            logger.debug(`Audio optimization progress: ${progress.percent}%`);
          })
          .on('end', () => {
            logger.debug(`Optimized audio: ${optimizedPath}`);
            resolve(this.getFileUrl(optimizedPath));
          })
          .on('error', (err) => {
            logger.error(`Failed to optimize audio: ${err.message}`);
            resolve(undefined); // Optimization is optional
          })
          .run();
      });
    } catch (error) {
      logger.error('Failed to optimize audio:', error);
      return undefined;
    }
  }

  private getFileUrl(filePath: string): string {
    const relativePath = path.relative(this.uploadPath, filePath);
    return `${this.cdnUrl}/${relativePath.replace(/\\/g, '/')}`;
  }
}