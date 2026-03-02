import { NextResponse } from "next/server";
import { PutObjectCommand } from "@aws-sdk/client-s3";

import { isAdmin } from "@/lib/auth/admin";
import { getR2Bucket, getR2Client, getR2PublicUrl } from "@/lib/r2/server";

export async function POST(request: Request) {
  try {
    const allowed = await isAdmin();
    if (!allowed) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Missing file" }, { status: 400 });
    }

    const extension = file.name.split(".").pop() ?? "mp3";
    const objectKey = `hymns/${Date.now()}-${crypto.randomUUID()}.${extension}`;
    const r2 = getR2Client();
    const bucket = getR2Bucket();

    await r2.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: objectKey,
        Body: Buffer.from(await file.arrayBuffer()),
        ContentType: file.type || "audio/mpeg",
      }),
    );

    return NextResponse.json({
      storagePath: getR2PublicUrl(objectKey),
      objectKey,
      mimeType: file.type || "audio/mpeg",
      fileSize: file.size,
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Upload failed" }, { status: 500 });
  }
}
