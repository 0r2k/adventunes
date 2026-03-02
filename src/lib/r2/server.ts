import { S3Client } from "@aws-sdk/client-s3";

import { requireServerEnv, serverEnv } from "@/lib/env/server";

function stripTrailingSlash(value: string) {
  return value.endsWith("/") ? value.slice(0, -1) : value;
}

function encodeObjectKey(key: string) {
  return key
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");
}

export function getR2Client() {
  const accountId = requireServerEnv("R2_ACCOUNT_ID");
  const accessKeyId = requireServerEnv("R2_ACCESS_KEY_ID");
  const secretAccessKey = requireServerEnv("R2_SECRET_ACCESS_KEY");

  return new S3Client({
    region: "auto",
    endpoint: serverEnv.R2_ENDPOINT ?? `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId,
      secretAccessKey,
    },
  });
}

export function getR2Bucket() {
  return requireServerEnv("R2_BUCKET");
}

export function getR2PublicUrl(objectKey: string) {
  const baseUrl = stripTrailingSlash(requireServerEnv("R2_PUBLIC_BASE_URL"));
  return `${baseUrl}/${encodeObjectKey(objectKey)}`;
}
