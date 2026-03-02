import Link from "next/link";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const steps = [
  "Crea categorías y etiquetas desde /admin/taxonomy.",
  "Crea un himno y carga estrofas/coro en el editor CMS.",
  "Agrega marcas de tiempo por variante de audio.",
  "Publica el himno y pruébalo en la vista de diapositivas.",
  "Instala la PWA para usarla como app en desktop/laptop.",
];

export default function OnboardingPage() {
  return (
    <main className="mx-auto max-w-4xl space-y-6 px-4 py-8">
      <div>
        <p className="text-sm uppercase tracking-[0.2em] text-amber-300">Onboarding</p>
        <h1 className="font-serif text-4xl text-stone-100">Primeros pasos del himnario</h1>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Checklist inicial</CardTitle>
        </CardHeader>
        <CardContent>
          <ol className="list-decimal space-y-2 pl-5 text-stone-200">
            {steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
          <div className="mt-6 flex gap-3">
            <Link href="/admin" className="rounded-md bg-amber-500 px-4 py-2 text-sm font-semibold text-stone-950">
              Abrir admin
            </Link>
            <Link href="/" className="rounded-md border border-stone-600 px-4 py-2 text-sm text-stone-100">
              Abrir catálogo
            </Link>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
