import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { v2 as cloudinary } from 'cloudinary';

@Injectable()
export class CloudinaryService {
  constructor(private configService: ConfigService) {
    cloudinary.config({
      cloud_name: this.configService.get<string>('CLOUDINARY_CLOUD_NAME'),
      api_key: this.configService.get<string>('CLOUDINARY_API_KEY'),
      api_secret: this.configService.get<string>('CLOUDINARY_API_SECRET'),
    });
  }

  async uploadImage(file: Express.Multer.File, folder: string = 'staff'): Promise<{ url: string; public_id: string }> {
    try {
      const result = await new Promise((resolve, reject) => {
        cloudinary.uploader.upload_stream(
          {
            resource_type: 'image',
            folder: folder,
            transformation: [
              { width: 400, height: 400, crop: 'fill', gravity: 'face' },
              { quality: 'auto' },
              { format: 'auto' }
            ]
          },
          (error, result) => {
            if (error) reject(error);
            else resolve(result);
          }
        ).end(file.buffer);
      });

      return {
        url: (result as any).secure_url,
        public_id: (result as any).public_id
      };
    } catch (error) {
      throw new Error(`Failed to upload image to Cloudinary: ${error.message}`);
    }
  }

  async deleteImage(publicId: string): Promise<void> {
    try {
      await cloudinary.uploader.destroy(publicId);
    } catch (error) {
      throw new Error(`Failed to delete image from Cloudinary: ${error.message}`);
    }
  }

  async uploadFromBase64(base64Data: string, folder: string = 'staff'): Promise<{ url: string; public_id: string }> {
    try {
      const result = await cloudinary.uploader.upload(base64Data, {
        folder: folder,
        transformation: [
          { width: 400, height: 400, crop: 'fill', gravity: 'face' },
          { quality: 'auto' },
          { format: 'auto' }
        ]
      });

      return {
        url: result.secure_url,
        public_id: result.public_id
      };
    } catch (error) {
      throw new Error(`Failed to upload base64 image to Cloudinary: ${error.message}`);
    }
  }

  /** Attendance photo (check-in / check-out). Already resized by the phone, so it is stored as-is (faster). */
  async uploadAttendancePhoto(file: Express.Multer.File, folder: string): Promise<{ url: string; public_id: string }> {
    const result = await new Promise<{ secure_url: string; public_id: string }>((resolve, reject) => {
      cloudinary.uploader
        .upload_stream(
          { resource_type: 'image', folder },
          (error, res) => (error || !res ? reject(error ?? new Error('Empty upload response')) : resolve(res)),
        )
        .end(file.buffer);
    });
    return { url: result.secure_url, public_id: result.public_id };
  }

  /* ── private files (employee documents) ── */

  /**
   * Uploads any file as a private ("authenticated") raw asset: it has no public URL and can only be
   * opened through privateDownloadUrl(). The returned public_id includes the file extension.
   */
  async uploadPrivateFile(file: Express.Multer.File, folder: string): Promise<{ public_id: string }> {
    const result = await new Promise<{ public_id: string }>((resolve, reject) => {
      cloudinary.uploader
        .upload_stream({ resource_type: 'raw', type: 'authenticated', folder }, (error, res) =>
          error || !res ? reject(error ?? new Error('Empty upload response')) : resolve(res),
        )
        .end(file.buffer);
    });
    return { public_id: result.public_id };
  }

  async deletePrivateFile(publicId: string): Promise<void> {
    await cloudinary.uploader.destroy(publicId, { resource_type: 'raw', type: 'authenticated', invalidate: true });
  }

  /** A signed link to a private file that stops working after `ttlSeconds`. */
  privateDownloadUrl(publicId: string, opts: { ttlSeconds?: number; attachment?: boolean } = {}): string {
    return cloudinary.utils.private_download_url(publicId, '', {
      resource_type: 'raw',
      type: 'authenticated',
      expires_at: Math.floor(Date.now() / 1000) + (opts.ttlSeconds ?? 300),
      attachment: opts.attachment ?? false,
    });
  }
}
