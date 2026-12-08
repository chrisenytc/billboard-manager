/**
 * S3 object storage.
 *
 * The SDK uses `S3_ENDPOINT`. Browsers load files from `S3_PUBLIC_URL`.
 * Inside Compose those differ: the endpoint is `http://seaweedfs:8333`
 * and the public URL is the host port. Deletes strip the public URL to
 * recover the key, then call the endpoint. Do not assume they are equal.
 */
import {
  CreateBucketCommand,
  DeleteObjectCommand,
  GetObjectCommand,
  HeadBucketCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";

type StorageConfig = {
  endpoint: string;
  region: string;
  bucket: string;
  accessKeyId: string;
  secretAccessKey: string;
  publicUrl: string;
};

export class StorageError extends Error {}

function storageConfig(): StorageConfig {
  const endpoint = process.env.S3_ENDPOINT;
  const bucket = process.env.S3_BUCKET;
  const accessKeyId = process.env.S3_ACCESS_KEY_ID;
  const secretAccessKey = process.env.S3_SECRET_ACCESS_KEY;
  const publicUrl = process.env.S3_PUBLIC_URL;

  if (!endpoint || !bucket || !accessKeyId || !secretAccessKey || !publicUrl) {
    throw new StorageError("Object storage is not configured.");
  }

  return {
    endpoint,
    region: process.env.S3_REGION || "us-east-1",
    bucket,
    accessKeyId,
    secretAccessKey,
    publicUrl: publicUrl.replace(/\/$/, ""),
  };
}

function clientFor(config: StorageConfig) {
  return new S3Client({
    region: config.region,
    endpoint: config.endpoint,
    forcePathStyle: true,
    credentials: {
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey,
    },
  });
}

async function ensureBucket(client: S3Client, bucket: string) {
  try {
    await client.send(new HeadBucketCommand({ Bucket: bucket }));
  } catch {
    await client.send(new CreateBucketCommand({ Bucket: bucket }));
  }
}

/**
 * Stores bytes and returns the browser-facing URL.
 *
 * The bucket is created when it is missing. The key is
 * `images/<uuid><extension>` under the public URL.
 *
 * @param input - File bytes, content type, and extension including the dot.
 * @returns Public URL stored on an image or billboard row.
 */
export async function uploadImageObject(input: {
  bytes: Uint8Array;
  contentType: string;
  extension: string;
}) {
  const config = storageConfig();
  const client = clientFor(config);
  const key = `images/${crypto.randomUUID()}${input.extension}`;

  try {
    await ensureBucket(client, config.bucket);
    await client.send(
      new PutObjectCommand({
        Bucket: config.bucket,
        Key: key,
        Body: input.bytes,
        ContentType: input.contentType,
      }),
    );
  } catch (error) {
    if (error instanceof StorageError) throw error;
    throw new StorageError("Could not store the image.");
  }

  return `${config.publicUrl}/${key}`;
}

/**
 * Object key for a URL this app stored, or `null` when the URL is external.
 *
 * The public URL is what browsers load. The app reads and deletes that
 * object through `S3_ENDPOINT`, so a loopback public host still works
 * inside Compose.
 */
function storedObjectKey(imageUrl: string, config: StorageConfig) {
  const prefix = `${config.publicUrl}/`;

  if (!imageUrl.startsWith(prefix)) return null;

  const key = decodeURIComponent(imageUrl.slice(prefix.length));

  if (!key || key.includes("..")) {
    throw new StorageError("Could not use the stored file.");
  }

  return key;
}

/**
 * Reads a stored image through the S3 endpoint.
 *
 * Browser URLs under `S3_PUBLIC_URL` are not fetched. Inside Compose that
 * host is the machine running the browser, which the app container cannot
 * reach. Other URLs are fetched as-is.
 *
 * @param imageUrl - Public URL previously returned by {@link uploadImageObject}.
 * @returns File bytes.
 */
export async function readImageObject(imageUrl: string) {
  const config = storageConfig();
  const key = storedObjectKey(imageUrl, config);

  if (key) {
    try {
      const result = await clientFor(config).send(
        new GetObjectCommand({
          Bucket: config.bucket,
          Key: key,
        }),
      );

      if (!result.Body) {
        throw new StorageError("Could not read the stored file.");
      }

      return new Uint8Array(await result.Body.transformToByteArray());
    } catch (error) {
      if (error instanceof StorageError) throw error;
      throw new StorageError("Could not read the stored file.");
    }
  }

  const response = await fetch(imageUrl);

  if (!response.ok) {
    throw new StorageError("Could not read the stored file.");
  }

  return new Uint8Array(await response.arrayBuffer());
}

/**
 * Deletes an object when `imageUrl` starts with `S3_PUBLIC_URL`.
 *
 * URLs outside that prefix are ignored. A key containing `..` is refused.
 *
 * @param imageUrl - Public URL previously returned by {@link uploadImageObject}.
 */
export async function deleteImageObject(imageUrl: string) {
  const config = storageConfig();
  let key: string | null;

  try {
    key = storedObjectKey(imageUrl, config);
  } catch (error) {
    if (error instanceof StorageError) {
      throw new StorageError("Could not remove the stored file.");
    }
    throw error;
  }

  if (!key) return;

  try {
    await clientFor(config).send(
      new DeleteObjectCommand({
        Bucket: config.bucket,
        Key: key,
      }),
    );
  } catch (error) {
    if (error instanceof StorageError) throw error;
    throw new StorageError("Could not remove the stored file.");
  }
}
