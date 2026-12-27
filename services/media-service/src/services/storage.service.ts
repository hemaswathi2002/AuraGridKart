import { randomUUID } from 'node:crypto';
import {
  CreateBucketCommand,
  DeleteObjectCommand,
  HeadBucketCommand,
  PutBucketPolicyCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import type { Logger } from '@auragrid/shared';
import { env } from '../config/env';

const client = (endpoint: string) =>
  new S3Client({
    endpoint,
    region: env.S3_REGION,
    forcePathStyle: true,
    credentials: { accessKeyId: env.S3_ACCESS_KEY, secretAccessKey: env.S3_SECRET_KEY },
    // Without this the SDK signs a checksum of an empty body into presigned URLs.
    requestChecksumCalculation: 'WHEN_REQUIRED',
  });

const internal = client(env.S3_ENDPOINT);
const signer = client(env.S3_PRESIGN_ENDPOINT ?? env.S3_ENDPOINT);

export const EXTENSIONS = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' } as const;
export const MAX_BYTES = 5 * 1024 * 1024;

export async function presign(folder: string, type: keyof typeof EXTENSIONS, size: number) {
  const key = `${folder}/${randomUUID()}.${EXTENSIONS[type]}`;
  const command = new PutObjectCommand({ Bucket: env.S3_BUCKET, Key: key, ContentType: type, ContentLength: size });
  // Signing both headers locks the upload to this exact type and size.
  const upload_url = await getSignedUrl(signer, command, {
    expiresIn: 300,
    signableHeaders: new Set(['content-type', 'content-length']),
  });
  return { upload_url, public_url: `${env.S3_PUBLIC_URL.replace(/\/$/, '')}/${key}`, key };
}

export const remove = (key: string) => internal.send(new DeleteObjectCommand({ Bucket: env.S3_BUCKET, Key: key }));

/** Local development only (MinIO). In production the R2 bucket is created in the Cloudflare dashboard. */
export async function ensureBucket(log: Logger, attempts = 20): Promise<void> {
  for (let i = 1; ; i++) {
    try {
      await internal.send(new HeadBucketCommand({ Bucket: env.S3_BUCKET })).catch(async (err) => {
        if (err?.$metadata?.httpStatusCode !== 404) throw err;
        await internal.send(new CreateBucketCommand({ Bucket: env.S3_BUCKET }));
      });
      await internal.send(
        new PutBucketPolicyCommand({
          Bucket: env.S3_BUCKET,
          Policy: JSON.stringify({
            Version: '2012-10-17',
            Statement: [
              { Effect: 'Allow', Principal: '*', Action: 's3:GetObject', Resource: `arn:aws:s3:::${env.S3_BUCKET}/*` },
            ],
          }),
        }),
      );
      log.info('bucket ready', { bucket: env.S3_BUCKET });
      return;
    } catch (err) {
      if (i >= attempts) throw err;
      log.warn('object storage not ready, retrying', { attempt: i, error: String(err) });
      await new Promise((r) => setTimeout(r, 1500));
    }
  }
}
