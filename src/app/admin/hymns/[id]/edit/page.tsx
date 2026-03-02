import Link from "next/link";
import { notFound } from "next/navigation";

import { HymnForm, type EditableHymn } from "@/features/admin/hymns/hymn-form";
import { getAdminHymnDetailById } from "@/features/hymns/server/repository";
import { prisma } from "@/lib/prisma";

interface EditPageProps {
  params: Promise<{ id: string }>;
}

function toEditableHymn(data: NonNullable<Awaited<ReturnType<typeof getAdminHymnDetailById>>>): EditableHymn {
  return {
    id: data.id,
    number: data.number,
    title: data.title,
    status: data.status,
    categorySlug: data.category.slug,
    tagNames: data.hymnTags.map((item) => item.tag.name),
    segments: data.segments.map((segment) => ({
      segmentKey: segment.segmentKey,
      type: segment.type,
      label: segment.label,
      lyrics: segment.lyrics,
      displayOrder: segment.displayOrder,
    })),
    audios: data.audios.map((audio) => ({
      variant: audio.variant,
      title: audio.title ?? "",
      storagePath: audio.storagePath,
      durationMs: audio.durationMs ?? undefined,
      mimeType: audio.mimeType ?? undefined,
      fileSize: audio.fileSize ?? undefined,
    })),
    timeline: data.timeline.map((entry) => ({
      audioVariant: entry.audioVariant,
      segmentKey: entry.segment.segmentKey,
      startMs: entry.startMs,
      orderIndex: entry.orderIndex,
    })),
  };
}

export default async function EditHymnPage({ params }: EditPageProps) {
  const { id } = await params;

  const [hymn, categories, tags] = await Promise.all([
    getAdminHymnDetailById(id),
    prisma.category.findMany({ orderBy: { name: "asc" } }),
    prisma.tag.findMany({ orderBy: { name: "asc" } }),
  ]);

  if (!hymn) {
    notFound();
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link href="/admin" className="text-sm text-amber-300 hover:underline">
          ← Volver a administración
        </Link>
        <Link href={`/hymns/${hymn.id}`} className="text-sm text-stone-200 hover:underline">
          Ver himno publicado
        </Link>
      </div>
      <HymnForm categories={categories} tags={tags} initialData={toEditableHymn(hymn)} />
    </div>
  );
}
