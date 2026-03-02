import { Suspense } from "react";

import { CatalogEmptyState } from "@/features/hymns/components/catalog-empty-state";
import { CatalogFilters } from "@/features/hymns/components/catalog-filters";
import { HymnList } from "@/features/hymns/components/hymn-list";
import { getCatalogFilters, listPublicHymns } from "@/features/hymns/server/repository";

interface HomePageProps {
  searchParams: Promise<{ q?: string; category?: string; tag?: string }>;
}

export const revalidate = 120;

async function CatalogContent({
  query,
  category,
  tag,
}: {
  query?: string;
  category?: string;
  tag?: string;
}) {
  const hymns = await listPublicHymns({ query, category, tag });

  if (hymns.length === 0) {
    return <CatalogEmptyState />;
  }

  return <HymnList hymns={hymns} />;
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const { q, category, tag } = await searchParams;
  const filters = await getCatalogFilters();

  return (
    <main className="mx-auto w-full max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <section className="space-y-2">
        <p className="text-sm uppercase tracking-[0.2em] text-amber-300">Catálogo público</p>
        <h1 className="font-serif text-4xl text-stone-100 sm:text-5xl">AdvenTunes</h1>
        <p className="max-w-3xl text-stone-300">
          Busca por número o nombre, filtra por categoría/etiquetas y abre cada himno en modo de diapositivas con texto
          manual o sincronización automática por audio.
        </p>
      </section>

      <CatalogFilters query={q} category={category} tag={tag} categories={filters.categories} tags={filters.tags} />

      <Suspense fallback={<p className="text-stone-300">Cargando himnos...</p>}>
        <CatalogContent query={q} category={category} tag={tag} />
      </Suspense>
    </main>
  );
}
