import { Injectable, Logger } from '@nestjs/common';
import { S3Client, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl as getPresigned } from '@aws-sdk/s3-request-presigner';

@Injectable()
export class R2Service {
  private readonly logger = new Logger(R2Service.name);
  private s3Client: S3Client;
  private bucketName: string;

  constructor() {
    const accessKeyId = process.env.R2_ACCESS_KEY_ID;
    const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
    const endpoint = process.env.R2_ENDPOINT;
    this.bucketName = process.env.R2_BUCKET_NAME || 'food-app-dev';

    if (!accessKeyId || !secretAccessKey || !endpoint) {
      this.logger.error(
        'Cloudflare R2 environment variables (R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_ENDPOINT) are missing from .env',
      );
    }

    this.s3Client = new S3Client({
      region: 'auto', // R2 requires region 'auto'
      endpoint,
      credentials: {
        accessKeyId: accessKeyId || '',
        secretAccessKey: secretAccessKey || '',
      },
    });
  }

  async getPresignedUrl(key: string): Promise<string> {
    if (!key) return '';
    // If it's already a full URL, return it directly
    if (key.startsWith('http://') || key.startsWith('https://')) {
      return key;
    }
    try {
      const command = new GetObjectCommand({
        Bucket: this.bucketName,
        Key: key,
      });
      // Generate presigned URL valid for 3600 seconds (1 hour)
      return await getPresigned(this.s3Client, command, { expiresIn: 3600 });
    } catch (error) {
      this.logger.error(
        `Error generating presigned URL for key: ${key}`,
        error,
      );
      return '';
    }
  }
}
