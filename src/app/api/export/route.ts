import { NextResponse } from "next/server";

import { isAdmin } from "@/lib/auth/admin";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const allowed = await isAdmin();
  if (!allowed) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const [categories, tags, hymns] = await Promise.all([
    prisma.category.findMany({ orderBy: { name: "asc" } }),
    prisma.tag.findMany({ orderBy: { name: "asc" } }),
    prisma.hymn.findMany({
      include: {
        category: true,
        hymnTags: {
          include: {
            tag: true,
          },
        },
        segments: {
          orderBy: { displayOrder: "asc" },
        },
        audios: true,
        timeline: {
          include: {
            segment: true,
          },
          orderBy: [{ audioVariant: "asc" }, { startMs: "asc" }],
        },
      },
      orderBy: { number: "asc" },
    }),
  ]);

  const payload = {
    exportedAt: new Date().toISOString(),
    categories,
    tags,
    hymns: hymns.map((hymn) => ({
      id: hymn.id,
      number: hymn.number,
      title: hymn.title,
      status: hymn.status,
      categorySlug: hymn.category.slug,
      tagNames: hymn.hymnTags.map((item) => item.tag.name),
      segments: hymn.segments.map((segment) => ({
        segmentKey: segment.segmentKey,
        type: segment.type,
        label: segment.label,
        lyrics: segment.lyrics,
        displayOrder: segment.displayOrder,
      })),
      audios: hymn.audios.map((audio) => ({
        variant: audio.variant,
        title: audio.title,
        storagePath: audio.storagePath,
        durationMs: audio.durationMs,
        mimeType: audio.mimeType,
        fileSize: audio.fileSize,
      })),
      timeline: hymn.timeline.map((entry) => ({
        audioVariant: entry.audioVariant,
        segmentKey: entry.segment.segmentKey,
        startMs: entry.startMs,
        orderIndex: entry.orderIndex,
      })),
    })),
  };

  return new NextResponse(JSON.stringify(payload, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="himnario-export-${Date.now()}.json"`,
    },
  });
}
