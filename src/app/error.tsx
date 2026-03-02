"use client";

import { useEffect } from "react";

import { Button } from "@/components/ui/button";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="mx-auto flex min-h-[60vh] max-w-3xl flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="font-serif text-4xl text-stone-100">Algo salió mal</h1>
      <p className="text-stone-300">Ocurrió un error inesperado. Intenta de nuevo.</p>
      <Button type="button" onClick={reset}>
        Reintentar
      </Button>
    </main>
  );
}
