import Link from "next/link";
import { Headphones, Music, Type } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { HymnListItem } from "@/features/hymns/types";

export function HymnList({ hymns }: { hymns: HymnListItem[] }) {
  return (
    <section className="grid gap-4">
      {hymns.map((hymn) => (
        <Card key={hymn.id} className="border-stone-700 bg-stone-900/70">
          <CardHeader className="flex flex-row items-center justify-between gap-4 pb-3">
            <div>
              <p className="text-sm text-amber-300">Himno #{hymn.number}</p>
              <CardTitle className="font-serif text-2xl">{hymn.title}</CardTitle>
            </div>
            <Badge variant="secondary">{hymn.categoryName}</Badge>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {hymn.tags.length > 0 ? (
                hymn.tags.map((tag) => (
                  <Badge key={tag} variant="outline">
                    {tag}
                  </Badge>
                ))
              ) : (
                <span className="text-sm text-stone-400">Sin etiquetas</span>
              )}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2 text-sm text-stone-300">
                <span className="inline-flex items-center gap-1 rounded-md bg-stone-800 px-2 py-1">
                  <Type className="h-4 w-4" />
                  Texto
                </span>
                {hymn.hasVoiceBg && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-stone-800 px-2 py-1">
                    <Headphones className="h-4 w-4" />
                    Voz + fondo
                  </span>
                )}
                {hymn.hasBgOnly && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-stone-800 px-2 py-1">
                    <Music className="h-4 w-4" />
                    Solo fondo
                  </span>
                )}
              </div>
              <Link
                href={`/hymns/${hymn.id}`}
                className="inline-flex h-10 items-center justify-center rounded-md bg-amber-500 px-4 text-sm font-semibold text-stone-950 hover:bg-amber-400"
              >
                Abrir diapositivas
              </Link>
            </div>
          </CardContent>
        </Card>
      ))}
    </section>
  );
}
