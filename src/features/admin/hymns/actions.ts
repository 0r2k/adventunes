"use server";

import { revalidatePath } from "next/cache";

import { ensureTimelineOrder } from "@/features/hymns/utils/timeline";
import { hymnUpsertSchema, type HymnUpsertInput } from "@/features/hymns/types";
import { requireAdmin, requireUser } from "@/lib/auth/admin";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/utils";

interface ActionResult {
  success: boolean;
  message: string;
  hymnId?: string;
}

async function ensureCategory(slugOrName: string) {
  const slug = slugify(slugOrName);
  const existing = await prisma.category.findUnique({
    where: { slug },
  });

  if (existing) {
    return existing;
  }

  return prisma.category.create({
    data: {
      name: slugOrName,
      slug,
      isDefault: false,
    },
  });
}

async function ensureTags(tagNames: string[]) {
  const unique = [...new Set(tagNames.map((tag) => tag.trim()).filter(Boolean))];

  const tags = await Promise.all(
    unique.map(async (name) => {
      const slug = slugify(name);
      const existing = await prisma.tag.findUnique({ where: { slug } });

      if (existing) {
        return existing;
      }

      return prisma.tag.create({
        data: {
          name,
          slug,
        },
      });
    }),
  );

  return tags;
}

function sortTimeline(input: HymnUpsertInput) {
  return [...input.timeline].sort((a, b) => {
    if (a.audioVariant !== b.audioVariant) {
      return a.audioVariant.localeCompare(b.audioVariant);
    }

    return a.startMs - b.startMs;
  });
}

function normalizeSlug(number: number, title: string) {
  return `${number}-${slugify(title)}`;
}

export async function upsertHymnAction(input: HymnUpsertInput): Promise<ActionResult> {
  try {
    await requireAdmin();
    const userId = await requireUser();

    const parsed = hymnUpsertSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        message: parsed.error.issues[0]?.message ?? "Datos inválidos",
      };
    }

    const payload = parsed.data;

    const segmentKeySet = new Set(payload.segments.map((segment) => segment.segmentKey));
    if (segmentKeySet.size !== payload.segments.length) {
      return {
        success: false,
        message: "Cada segmento debe tener un segmentKey único.",
      };
    }

    const timelineOrdered = ensureTimelineOrder(
      payload.timeline.map((entry) => ({
        audioVariant: entry.audioVariant,
        startMs: entry.startMs,
        orderIndex: entry.orderIndex,
      })),
    );

    if (!timelineOrdered) {
      return {
        success: false,
        message: "El timeline debe ser ascendente por variante y con orderIndex consecutivo.",
      };
    }

    const category = await ensureCategory(payload.categorySlug);
    const tags = await ensureTags(payload.tagNames);

    const hymnId = await prisma.$transaction(async (tx) => {
      const hymn = payload.id
        ? await tx.hymn.update({
            where: { id: payload.id },
            data: {
              number: payload.number,
              title: payload.title,
              slug: normalizeSlug(payload.number, payload.title),
              status: payload.status,
              categoryId: category.id,
            },
          })
        : await tx.hymn.create({
            data: {
              number: payload.number,
              title: payload.title,
              slug: normalizeSlug(payload.number, payload.title),
              status: payload.status,
              categoryId: category.id,
              createdBy: userId,
            },
          });

      await tx.hymnTag.deleteMany({ where: { hymnId: hymn.id } });
      await tx.hymnTimeline.deleteMany({ where: { hymnId: hymn.id } });
      await tx.hymnSegment.deleteMany({ where: { hymnId: hymn.id } });

      await Promise.all(
        payload.audios.map((audio) =>
          tx.hymnAudio.upsert({
            where: {
              hymnId_variant: {
                hymnId: hymn.id,
                variant: audio.variant,
              },
            },
            create: {
              hymnId: hymn.id,
              variant: audio.variant,
              title: audio.title,
              storagePath: audio.storagePath,
              durationMs: audio.durationMs,
              mimeType: audio.mimeType,
              fileSize: audio.fileSize,
            },
            update: {
              title: audio.title,
              storagePath: audio.storagePath,
              durationMs: audio.durationMs,
              mimeType: audio.mimeType,
              fileSize: audio.fileSize,
            },
          }),
        ),
      );

      const segments = await Promise.all(
        [...payload.segments]
          .sort((a, b) => a.displayOrder - b.displayOrder)
          .map((segment) =>
            tx.hymnSegment.create({
              data: {
                hymnId: hymn.id,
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

      const timeline = sortTimeline(payload);
      await Promise.all(
        timeline.map((entry) => {
          const segmentId = segmentByKey.get(entry.segmentKey);
          if (!segmentId) {
            throw new Error(`Timeline segmentKey ${entry.segmentKey} does not exist`);
          }

          return tx.hymnTimeline.create({
            data: {
              hymnId: hymn.id,
              audioVariant: entry.audioVariant,
              segmentId,
              startMs: entry.startMs,
              orderIndex: entry.orderIndex,
            },
          });
        }),
      );

      await Promise.all(
        tags.map((tag) =>
          tx.hymnTag.create({
            data: {
              hymnId: hymn.id,
              tagId: tag.id,
            },
          }),
        ),
      );

      return hymn.id;
    });

    revalidatePath("/");
    revalidatePath("/admin");
    revalidatePath(`/hymns/${hymnId}`);
    revalidatePath(`/admin/hymns/${hymnId}/edit`);

    return {
      success: true,
      message: "Himno guardado correctamente.",
      hymnId,
    };
  } catch (error) {
    console.error(error);
    return {
      success: false,
      message: "No se pudo guardar el himno.",
    };
  }
}

export async function deleteHymnAction(hymnId: string): Promise<ActionResult> {
  try {
    await requireAdmin();

    await prisma.hymn.delete({
      where: { id: hymnId },
    });

    revalidatePath("/");
    revalidatePath("/admin");

    return {
      success: true,
      message: "Himno eliminado.",
    };
  } catch (error) {
    console.error(error);
    return {
      success: false,
      message: "No se pudo eliminar el himno.",
    };
  }
}
