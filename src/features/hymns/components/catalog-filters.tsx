import Link from "next/link";
import { Button as BaseButton } from "@base-ui/react";

import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { cn } from "@/lib/utils";

interface CatalogFiltersProps {
  query?: string;
  category?: string;
  tag?: string;
  categories: Array<{ id: string; name: string; slug: string; count: number }>;
  tags: Array<{ id: string; name: string; slug: string; count: number }>;
}

export function CatalogFilters({ query, category, tag, categories, tags }: CatalogFiltersProps) {
  return (
    <form className="grid gap-3 rounded-xl border border-amber-500/20 bg-stone-900/60 p-4 md:grid-cols-4" method="GET">
      <Input name="q" defaultValue={query} placeholder="Buscar por número o nombre" />

      <Select
        name="category"
        defaultValue={category ?? ""}
        options={[
          { value: "", label: "Todas las categorías" },
          ...categories.map((item) => ({
            value: item.slug,
            label: `${item.name} (${item.count})`,
          })),
        ]}
      />

      <Select
        name="tag"
        defaultValue={tag ?? ""}
        options={[
          { value: "", label: "Todas las etiquetas" },
          ...tags.map((item) => ({
            value: item.slug,
            label: `${item.name} (${item.count})`,
          })),
        ]}
      />

      <div className="flex items-center gap-2">
        <BaseButton
          type="submit"
          className={cn(
            "inline-flex h-10 flex-1 items-center justify-center rounded-md bg-amber-500 px-4 text-sm font-semibold text-stone-950 transition hover:bg-amber-400",
          )}
        >
          Buscar
        </BaseButton>
        <Link
          href="/"
          className="inline-flex h-10 items-center justify-center rounded-md border border-stone-700 px-4 text-sm text-stone-200 hover:bg-stone-800"
        >
          Limpiar
        </Link>
      </div>
    </form>
  );
}
