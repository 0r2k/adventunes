import Link from "next/link";
import { notFound } from "next/navigation";

import { Badge } from "@/components/ui/badge";
import { HymnPlayer } from "@/features/hymns/components/hymn-player";
import { getHymnDetailById } from "@/features/hymns/server/repository";

interface HymnPageProps {
  params: Promise<{ id: string }>;
}

export const revalidate = 120;

export default async function HymnPage({ params }: HymnPageProps) {
  const { id } = await params;
  const hymn = await getHymnDetailById(id);

  if (!hymn) {
    notFound();
  }

  return (
    <main className="mx-auto w-full max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="space-y-3">
        <Link href="/" className="text-sm text-amber-300 hover:underline">
          ← Volver al catálogo
        </Link>
        <h1 className="font-serif text-4xl text-stone-100">
          Himno #{hymn.number}: {hymn.title}
        </h1>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary">{hymn.category.name}</Badge>
          {hymn.tags.map((tag) => (
            <Badge key={tag.id} variant="outline">
              {tag.name}
            </Badge>
          ))}
        </div>
      </div>

      <HymnPlayer hymn={hymn} />
    </main>
  );
}
