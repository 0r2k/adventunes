import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { getR2PublicUrl } from "@/lib/r2/server";

interface AudioRouteProps {
  params: Promise<{ audioId: string }>;
}

export async function GET(_request: Request, { params }: AudioRouteProps) {
  try {
    const { audioId } = await params;

    const audio = await prisma.hymnAudio.findUnique({
      where: {
        id: audioId,
      },
    });

    if (!audio) {
      return NextResponse.json({ error: "Audio not found" }, { status: 404 });
    }

    const sourceUrl =
      audio.storagePath.startsWith("http://") || audio.storagePath.startsWith("https://")
        ? audio.storagePath
        : getR2PublicUrl(audio.storagePath);

    const upstream = await fetch(sourceUrl);
    if (!upstream.ok) {
      return NextResponse.json({ error: "Audio upstream unavailable" }, { status: 502 });
    }

    return new NextResponse(upstream.body, {
      status: 200,
      headers: {
        "Content-Type": upstream.headers.get("content-type") ?? audio.mimeType ?? "audio/mpeg",
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Unable to serve audio" }, { status: 500 });
  }
}
