import Link from "next/link";

import { HymnForm } from "@/features/admin/hymns/hymn-form";
import { prisma } from "@/lib/prisma";

export default async function NewHymnPage() {
  const [categories, tags] = await Promise.all([
    prisma.category.findMany({ orderBy: { name: "asc" } }),
    prisma.tag.findMany({ orderBy: { name: "asc" } }),
  ]);

  return (
    <div className="space-y-4">
      <Link href="/admin" className="text-sm text-amber-300 hover:underline">
        ← Volver a administración
      </Link>
      <HymnForm categories={categories} tags={tags} />
    </div>
  );
}
