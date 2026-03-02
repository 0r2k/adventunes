import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { AudioVariant, HymnStatus, SegmentType } from "@prisma/client";
import { z } from "zod";

import { isAdmin } from "@/lib/auth/admin";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/utils";

const importSchema = z.object({
  hymns: z.array(
    z.object({
      number: z.number().int().positive(),
      title: z.string().min(1),
      status: z.nativeEnum(HymnStatus).default(HymnStatus.DRAFT),
      categorySlug: z.string().min(1),
      tagNames: z.array(z.string()).default([]),
      segments: z.array(
        z.object({
          segmentKey: z.string().min(1),
          type: z.nativeEnum(SegmentType),
          label: z.string().min(1),
          lyrics: z.string().min(1),
          displayOrder: z.number().int().nonnegative(),
        }),
      ),
      audios: z
        .array(
          z.object({
            variant: z.nativeEnum(AudioVariant),
            title: z.string().nullable().optional(),
            storagePath: z.string().min(1),
            durationMs: z.number().int().positive().nullable().optional(),
            mimeType: z.string().nullable().optional(),
            fileSize: z.number().int().positive().nullable().optional(),
          }),
        )
        .default([]),
      timeline: z
        .array(
          z.object({
            audioVariant: z.nativeEnum(AudioVariant),
            segmentKey: z.string().min(1),
            startMs: z.number().int().nonnegative(),
            orderIndex: z.number().int().nonnegative(),
          }),
        )
        .default([]),
    }),
  ),
});

export async function POST(request: Request) {
  const allowed = await isAdmin();
  if (!allowed) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Missing JSON file" }, { status: 400 });
    }

    const json = JSON.parse(await file.text());
    const parsed = importSchema.safeParse(json);

    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "JSON inválido" }, { status: 400 });
    }

    await prisma.$transaction(async (tx) => {
      for (const hymn of parsed.data.hymns) {
        const categorySlug = slugify(hymn.categorySlug);

        const category = await tx.category.upsert({
          where: { slug: categorySlug },
          update: { name: hymn.categorySlug },
          create: { slug: categorySlug, name: hymn.categorySlug },
        });

        const upsertedHymn = await tx.hymn.upsert({
          where: { number: hymn.number },
          update: {
            title: hymn.title,
            slug: `${hymn.number}-${slugify(hymn.title)}`,
            status: hymn.status,
            categoryId: category.id,
          },
          create: {
            number: hymn.number,
            title: hymn.title,
            slug: `${hymn.number}-${slugify(hymn.title)}`,
            status: hymn.status,
            categoryId: category.id,
          },
        });

        await tx.hymnTag.deleteMany({ where: { hymnId: upsertedHymn.id } });
        await tx.hymnTimeline.deleteMany({ where: { hymnId: upsertedHymn.id } });
        await tx.hymnSegment.deleteMany({ where: { hymnId: upsertedHymn.id } });

        const segments = await Promise.all(
          hymn.segments.map((segment) =>
            tx.hymnSegment.create({
              data: {
                hymnId: upsertedHymn.id,
                segmentKey: segment.segmentKey,
                type: segment.type,
                label: segment.label,
                lyrics: segment.lyrics,
                displayOrder: segment.displayOrder,
              },
            }),
          ),
        );

        const segmentByKey = new Map(segments.map((segment) => [segment.segmentKey, segment.id]));

        await Promise.all(
          hymn.audios.map((audio) =>
            tx.hymnAudio.upsert({
              where: {
                hymnId_variant: {
                  hymnId: upsertedHymn.id,
                  variant: audio.variant,
                },
              },
              update: {
                title: audio.title ?? undefined,
                storagePath: audio.storagePath,
                durationMs: audio.durationMs ?? undefined,
                mimeType: audio.mimeType ?? undefined,
                fileSize: audio.fileSize ?? undefined,
              },
              create: {
                hymnId: upsertedHymn.id,
                variant: audio.variant,
                title: audio.title ?? undefined,
                storagePath: audio.storagePath,
                durationMs: audio.durationMs ?? undefined,
                mimeType: audio.mimeType ?? undefined,
                fileSize: audio.fileSize ?? undefined,
              },
            }),
          ),
        );

        await Promise.all(
          hymn.timeline.map((entry) => {
            const segmentId = segmentByKey.get(entry.segmentKey);
            if (!segmentId) {
              return Promise.resolve(null);
            }

            return tx.hymnTimeline.create({
              data: {
                hymnId: upsertedHymn.id,
                audioVariant: entry.audioVariant,
                segmentId,
                startMs: entry.startMs,
                orderIndex: entry.orderIndex,
              },
            });
          }),
        );

        for (const tagName of hymn.tagNames) {
          const tag = await tx.tag.upsert({
            where: { slug: slugify(tagName) },
            update: { name: tagName },
            create: {
              name: tagName,
              slug: slugify(tagName),
            },
          });

          await tx.hymnTag.create({
            data: {
              hymnId: upsertedHymn.id,
              tagId: tag.id,
            },
          });
        }
      }
    });

    revalidatePath("/");
    revalidatePath("/admin");

    return NextResponse.json({ message: "Importación JSON completada." });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Importación JSON fallida." }, { status: 500 });
  }
}
