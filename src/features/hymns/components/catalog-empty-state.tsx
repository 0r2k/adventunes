import Link from "next/link";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function CatalogEmptyState() {
  return (
    <Card className="border-amber-500/30 bg-stone-900/50">
      <CardHeader>
        <CardTitle className="font-serif">Todavía no hay himnos disponibles</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm text-stone-300">
        <p>Empieza creando himnos desde el panel de administración o importa un archivo CSV/JSON.</p>
        <Link href="/admin" className="inline-flex text-amber-300 underline-offset-4 hover:underline">
          Ir al panel admin
        </Link>
      </CardContent>
    </Card>
  );
}
