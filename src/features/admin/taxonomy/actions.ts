"use server";

import { revalidatePath } from "next/cache";

import { requireAdmin } from "@/lib/auth/admin";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/utils";

interface TaxonomyActionResult {
  success: boolean;
  message: string;
}

export async function createCategoryAction(name: string): Promise<TaxonomyActionResult> {
  try {
    await requireAdmin();

    const clean = name.trim();
    if (!clean) {
      return { success: false, message: "El nombre de categoría es obligatorio." };
    }

    await prisma.category.upsert({
      where: { slug: slugify(clean) },
      update: {
        name: clean,
      },
      create: {
        name: clean,
        slug: slugify(clean),
      },
    });

    revalidatePath("/admin");
    revalidatePath("/admin/taxonomy");
    revalidatePath("/");

    return {
      success: true,
      message: "Categoría guardada.",
    };
  } catch (error) {
    console.error(error);
    return {
      success: false,
      message: "No se pudo guardar la categoría.",
    };
  }
}

export async function createTagAction(name: string): Promise<TaxonomyActionResult> {
  try {
    await requireAdmin();

    const clean = name.trim();
    if (!clean) {
      return { success: false, message: "El nombre de etiqueta es obligatorio." };
    }

    await prisma.tag.upsert({
      where: { slug: slugify(clean) },
      update: {
        name: clean,
      },
      create: {
        name: clean,
        slug: slugify(clean),
      },
    });

    revalidatePath("/admin");
    revalidatePath("/admin/taxonomy");
    revalidatePath("/");

    return {
      success: true,
      message: "Etiqueta guardada.",
    };
  } catch (error) {
    console.error(error);
    return {
      success: false,
      message: "No se pudo guardar la etiqueta.",
    };
  }
}
