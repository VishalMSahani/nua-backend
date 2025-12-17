import { S3Client } from "@aws-sdk/client-s3";
import { Upload } from "@aws-sdk/lib-storage";
import { GetObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { Readable } from "stream";
import crypto from "crypto";

let r2Client: S3Client | null = null;

const getR2Client = (): S3Client => {
  if (!r2Client) {
    // Validate R2 configuration
    if (!process.env.R2_ACCOUNT_ID || !process.env.R2_ACCESS_KEY_ID || !process.env.R2_SECRET_ACCESS_KEY || !process.env.R2_BUCKET_NAME) {
      throw new Error("Missing R2 configuration. Please check your .env file. Required: R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME");
    }

    const r2Endpoint = `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`;

    r2Client = new S3Client({
      region: "auto",
      endpoint: r2Endpoint,
      credentials: {
        accessKeyId: process.env.R2_ACCESS_KEY_ID,
        secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
      },
    });
  }
  return r2Client;
};

export const uploadToR2 = async (
  file: Express.Multer.File
): Promise<string> => {
  const client = getR2Client();
  const fileExtension = file.originalname.split(".").pop();
  const fileName = `${crypto.randomBytes(16).toString("hex")}.${fileExtension}`;
  const key = `uploads/${fileName}`;

  const upload = new Upload({
    client,
    params: {
      Bucket: process.env.R2_BUCKET_NAME || "",
      Key: key,
      Body: file.buffer,
      ContentType: file.mimetype,
    },
  });

  await upload.done();

  // Always return just the key (not the full URL)
  // This ensures consistency in the database
  return key;
};

export const getFileFromR2 = async (key: string): Promise<Readable> => {
  const client = getR2Client();
  
  // Handle legacy URLs - extract just the key path
  let actualKey = key;
  if (key.startsWith('http://') || key.startsWith('https://')) {
    // Extract the path after the domain
    const url = new URL(key);
    actualKey = url.pathname.startsWith('/') ? url.pathname.substring(1) : url.pathname;
  }
  
  const command = new GetObjectCommand({
    Bucket: process.env.R2_BUCKET_NAME || "",
    Key: actualKey,
  });

  const response = await client.send(command);

  if (!response.Body) {
    throw new Error("File not found in R2");
  }

  return response.Body as Readable;
};

export const deleteFromR2 = async (key: string): Promise<void> => {
  const client = getR2Client();
  const command = new DeleteObjectCommand({
    Bucket: process.env.R2_BUCKET_NAME || "",
    Key: key,
  });

  await client.send(command);
};

export default getR2Client;
