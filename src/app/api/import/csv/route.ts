import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import Papa from "papaparse";
import { HymnStatus, SegmentType } from "@prisma/client";

import { isAdmin } from "@/lib/auth/admin";
import { prisma } from "@/lib/prisma";
import { parseCsvList, slugify } from "@/lib/utils";

interface CsvRow {
  number?: string;
  title?: string;
  category?: string;
  tags?: string;
  lyrics?: string;
}

function splitLyricsIntoSegments(lyrics: string) {
  const blocks = lyrics
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .filter(Boolean);

  return blocks.map((block, index) => ({
    segmentKey: `verse-${index + 1}`,
    type: SegmentType.VERSE,
    label: `Estrofa ${index + 1}`,
    lyrics: block,
    displayOrder: index,
  }));
}

export async function POST(request: Request) {
  const allowed = await isAdmin();
  if (!allowed) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Missing CSV file" }, { status: 400 });
    }

    const csvText = await file.text();
    const parsed = Papa.parse<CsvRow>(csvText, {
      header: true,
      skipEmptyLines: true,
    });

    if (parsed.errors.length > 0) {
      return NextResponse.json({ error: `CSV inválido: ${parsed.errors[0]?.message ?? "error"}` }, { status: 400 });
    }

    let imported = 0;

    await prisma.$transaction(async (tx) => {
      for (const row of parsed.data) {
        const number = Number.parseInt(row.number ?? "", 10);
        const title = row.title?.trim();

        if (!title || Number.isNaN(number) || number <= 0) {
          continue;
        }

        const categoryName = row.category?.trim() || "Himno";
        const categorySlug = slugify(categoryName);

        const category = await tx.category.upsert({
          where: { slug: categorySlug },
          update: { name: categoryName },
          create: {
            name: categoryName,
            slug: categorySlug,
          },
        });

        const hymn = await tx.hymn.upsert({
          where: { number },
          update: {
            title,
            slug: `${number}-${slugify(title)}`,
            status: HymnStatus.DRAFT,
            categoryId: category.id,
          },
          create: {
            number,
            title,
            slug: `${number}-${slugify(title)}`,
            status: HymnStatus.DRAFT,
            categoryId: category.id,
          },
        });

        await tx.hymnTag.deleteMany({ where: { hymnId: hymn.id } });
        await tx.hymnTimeline.deleteMany({ where: { hymnId: hymn.id } });
        await tx.hymnSegment.deleteMany({ where: { hymnId: hymn.id } });

        const segments = splitLyricsIntoSegments(row.lyrics?.trim() || "");
        await Promise.all(
          (segments.length > 0
            ? segments
            : [
                {
                  segmentKey: "verse-1",
                  type: SegmentType.VERSE,
                  label: "Estrofa 1",
                  lyrics: "",
                  displayOrder: 0,
                },
              ]
          ).map((segment) =>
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

        const tags = parseCsvList(row.tags ?? "");
        for (const tagName of tags) {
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
              hymnId: hymn.id,
              tagId: tag.id,
            },
          });
        }

        imported += 1;
      }
    });

    revalidatePath("/");
    revalidatePath("/admin");

    return NextResponse.json({ message: `Importación CSV completada. Himnos procesados: ${imported}.` });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Importación CSV fallida." }, { status: 500 });
  }
}
