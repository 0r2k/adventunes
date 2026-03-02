import { TaxonomyManager } from "@/features/admin/taxonomy/taxonomy-manager";
import { prisma } from "@/lib/prisma";

export default async function TaxonomyPage() {
  const [categories, tags] = await Promise.all([
    prisma.category.findMany({ orderBy: { name: "asc" } }),
    prisma.tag.findMany({ orderBy: { name: "asc" } }),
  ]);

  return <TaxonomyManager categories={categories} tags={tags} />;
}
