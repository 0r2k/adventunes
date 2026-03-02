"use client";

import { useState } from "react";

export function ImportExportCard() {
  const [message, setMessage] = useState<string | null>(null);

  async function uploadFile(path: string, file: File | null) {
    if (!file) return;

    const body = new FormData();
    body.append("file", file);

    const response = await fetch(path, {
      method: "POST",
      body,
    });

    const payload = (await response.json()) as { message?: string; error?: string };
    if (!response.ok) {
      setMessage(payload.error ?? "No se pudo importar");
      return;
    }

    setMessage(payload.message ?? "Importación completada");
  }

  return (
    <section className="space-y-3 rounded-xl border border-stone-800 bg-stone-900/70 p-4">
      <h2 className="text-lg font-semibold text-stone-100">Importación / exportación</h2>

      <div className="flex flex-wrap items-center gap-2">
        <a
          href="/api/export"
          className="inline-flex h-10 items-center justify-center rounded-md border border-stone-600 px-4 text-sm text-stone-100 hover:bg-stone-800"
        >
          Exportar JSON
        </a>

        <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-stone-600 px-4 py-2 text-sm text-stone-100 hover:bg-stone-800">
          Importar JSON
          <input type="file" accept="application/json" className="hidden" onChange={(event) => uploadFile("/api/import/json", event.target.files?.[0] ?? null)} />
        </label>

        <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-stone-600 px-4 py-2 text-sm text-stone-100 hover:bg-stone-800">
          Importar CSV
          <input
            type="file"
            accept="text/csv"
            className="hidden"
            onChange={(event) => uploadFile("/api/import/csv", event.target.files?.[0] ?? null)}
          />
        </label>
      </div>

      {message ? <p className="text-sm text-stone-300">{message}</p> : null}
    </section>
  );
}
