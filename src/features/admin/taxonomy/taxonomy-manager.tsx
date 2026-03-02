"use client";

import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createCategoryAction, createTagAction } from "@/features/admin/taxonomy/actions";

interface TaxonomyManagerProps {
  categories: Array<{ id: string; name: string; slug: string }>;
  tags: Array<{ id: string; name: string; slug: string }>;
}

export function TaxonomyManager({ categories, tags }: TaxonomyManagerProps) {
  const [categoryName, setCategoryName] = useState("");
  const [tagName, setTagName] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function saveCategory() {
    startTransition(async () => {
      const result = await createCategoryAction(categoryName);
      setMessage(result.message);
      if (result.success) setCategoryName("");
    });
  }

  function saveTag() {
    startTransition(async () => {
      const result = await createTagAction(tagName);
      setMessage(result.message);
      if (result.success) setTagName("");
    });
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="space-y-3 rounded-xl border border-stone-800 bg-stone-900/70 p-4">
        <h2 className="text-lg font-semibold text-stone-100">Categorías</h2>
        <div className="flex items-center gap-2">
          <Input value={categoryName} onChange={(event) => setCategoryName(event.target.value)} placeholder="Ej: Cántico" />
          <Button type="button" disabled={pending} onClick={saveCategory}>
            Guardar
          </Button>
        </div>
        <ul className="space-y-1 text-sm text-stone-300">
          {categories.map((category) => (
            <li key={category.id}>• {category.name}</li>
          ))}
        </ul>
      </section>

      <section className="space-y-3 rounded-xl border border-stone-800 bg-stone-900/70 p-4">
        <h2 className="text-lg font-semibold text-stone-100">Etiquetas</h2>
        <div className="flex items-center gap-2">
          <Input value={tagName} onChange={(event) => setTagName(event.target.value)} placeholder="Ej: Navidad" />
          <Button type="button" disabled={pending} onClick={saveTag}>
            Guardar
          </Button>
        </div>
        <ul className="space-y-1 text-sm text-stone-300">
          {tags.map((tag) => (
            <li key={tag.id}>• {tag.name}</li>
          ))}
        </ul>
      </section>

      {message ? <p className="text-sm text-stone-200 lg:col-span-2">{message}</p> : null}
    </div>
  );
}
