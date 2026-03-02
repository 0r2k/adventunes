import { AudioVariant, Prisma } from "@prisma/client";

import type { HymnDetail, HymnListItem } from "@/features/hymns/types";
import { prisma } from "@/lib/prisma";

interface ListOptions {
  query?: string;
  category?: string;
  tag?: string;
}

function toListItem(hymn: {
  id: string;
  number: number;
  title: string;
  category: { name: string };
  hymnTags: Array<{ tag: { name: string } }>;
  audios: Array<{ variant: AudioVariant }>;
}): HymnListItem {
  return {
    id: hymn.id,
    number: hymn.number,
    title: hymn.title,
    categoryName: hymn.category.name,
    tags: hymn.hymnTags.map((tag) => tag.tag.name),
    hasVoiceBg: hymn.audios.some((audio) => audio.variant === AudioVariant.VOICE_BG),
    hasBgOnly: hymn.audios.some((audio) => audio.variant === AudioVariant.BG_ONLY),
  };
}

export async function listPublicHymns(options: ListOptions = {}) {
  const query = options.query?.trim();
  const numberValue = query ? Number.parseInt(query, 10) : NaN;

  const where: Prisma.HymnWhereInput = {
    status: "PUBLISHED",
    category: options.category
      ? {
          slug: options.category,
        }
      : undefined,
    hymnTags: options.tag
      ? {
          some: {
            tag: {
              slug: options.tag,
            },
          },
        }
      : undefined,
    OR: query
      ? [
          {
            title: {
              contains: query,
              mode: "insensitive",
            },
          },
          ...(Number.isNaN(numberValue)
            ? []
            : [
                {
                  number: numberValue,
                },
              ]),
        ]
      : undefined,
  };

  try {
    const hymns = await prisma.hymn.findMany({
      where,
      include: {
        category: true,
        hymnTags: {
          include: {
            tag: true,
          },
        },
        audios: true,
      },
      orderBy: { number: "asc" },
    });

    return hymns.map(toListItem);
  } catch (error) {
    console.error("listPublicHymns failed", error);
    return [];
  }
}

export async function getCatalogFilters() {
  try {
    const [categories, tags] = await Promise.all([
      prisma.category.findMany({
        orderBy: { name: "asc" },
        include: {
          _count: {
            select: {
              hymns: {
                where: {
                  status: "PUBLISHED",
                },
              },
            },
          },
        },
      }),
      prisma.tag.findMany({
        orderBy: { name: "asc" },
        include: {
          _count: {
            select: {
              hymnTags: {
                where: {
                  hymn: {
                    status: "PUBLISHED",
                  },
                },
              },
            },
          },
        },
      }),
    ]);

    return {
      categories: categories.map((category) => ({
        id: category.id,
        name: category.name,
        slug: category.slug,
        count: category._count.hymns,
      })),
      tags: tags.map((tag) => ({
        id: tag.id,
        name: tag.name,
        slug: tag.slug,
        count: tag._count.hymnTags,
      })),
    };
  } catch (error) {
    console.error("getCatalogFilters failed", error);
    return { categories: [], tags: [] };
  }
}

export async function getHymnDetailById(id: string): Promise<HymnDetail | null> {
  try {
    const hymn = await prisma.hymn.findUnique({
      where: { id },
      include: {
        category: true,
        hymnTags: {
          include: { tag: true },
        },
        segments: {
          orderBy: { displayOrder: "asc" },
        },
        audios: {
          orderBy: { variant: "asc" },
        },
        timeline: {
          orderBy: [{ audioVariant: "asc" }, { startMs: "asc" }],
        },
      },
    });

    if (!hymn || hymn.status !== "PUBLISHED") {
      return null;
    }

    return {
      id: hymn.id,
      number: hymn.number,
      title: hymn.title,
      category: {
        id: hymn.category.id,
        name: hymn.category.name,
        slug: hymn.category.slug,
      },
      tags: hymn.hymnTags.map((item) => ({
        id: item.tag.id,
        name: item.tag.name,
        slug: item.tag.slug,
      })),
      segments: hymn.segments.map((segment) => ({
        id: segment.id,
        segmentKey: segment.segmentKey,
        type: segment.type,
        label: segment.label,
        lyrics: segment.lyrics,
        displayOrder: segment.displayOrder,
      })),
      audioVariants: hymn.audios.map((audio) => ({
        id: audio.id,
        variant: audio.variant,
        title: audio.title,
        storagePath: audio.storagePath,
        durationMs: audio.durationMs,
      })),
      timeline: hymn.timeline.map((entry) => ({
        id: entry.id,
        audioVariant: entry.audioVariant,
        segmentId: entry.segmentId,
        startMs: entry.startMs,
        orderIndex: entry.orderIndex,
      })),
    };
  } catch (error) {
    console.error("getHymnDetailById failed", error);
    return null;
  }
}

export async function listAdminHymns(query?: string) {
  const filter = query?.trim();
  const numberValue = filter ? Number.parseInt(filter, 10) : NaN;

  try {
    return prisma.hymn.findMany({
      where: filter
        ? {
            OR: [
              {
                title: {
                  contains: filter,
                  mode: "insensitive",
                },
              },
              ...(Number.isNaN(numberValue) ? [] : [{ number: numberValue }]),
            ],
          }
        : undefined,
      include: {
        category: true,
        _count: {
          select: {
            segments: true,
            timeline: true,
          },
        },
      },
      orderBy: [{ number: "asc" }],
    });
  } catch (error) {
    console.error("listAdminHymns failed", error);
    return [];
  }
}

export async function getAdminHymnDetailById(id: string) {
  try {
    return prisma.hymn.findUnique({
      where: { id },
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
    });
  } catch (error) {
    console.error("getAdminHymnDetailById failed", error);
    return null;
  }
}
