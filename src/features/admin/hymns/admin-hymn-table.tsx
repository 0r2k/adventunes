"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { deleteHymnAction } from "@/features/admin/hymns/actions";
import { trpc } from "@/trpc/react";

export function AdminHymnTable() {
  const [query, setQuery] = useState("");
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [deleteTransition, startDeleteTransition] = useTransition();
  const queryClient = useQueryClient();

  const input = useMemo(() => ({ query: query.trim() || undefined }), [query]);
  const searchQuery = trpc.hymn.adminSearch.useQuery(input);

  async function handleDelete(hymnId: string) {
    setPendingDeleteId(hymnId);
    startDeleteTransition(async () => {
      const response = await deleteHymnAction(hymnId);
      setPendingDeleteId(null);

      if (!response.success) {
        alert(response.message);
        return;
      }

      await queryClient.invalidateQueries();
    });
  }

  return (
    <div className="space-y-4 rounded-xl border border-stone-800 bg-stone-900/70 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Buscar en admin por número o nombre"
          className="max-w-md"
        />
        <Link
          href="/admin/hymns/new"
          className="inline-flex h-10 items-center justify-center rounded-md bg-amber-500 px-4 text-sm font-semibold text-stone-950 hover:bg-amber-400"
        >
          Nuevo himno
        </Link>
      </div>

      {searchQuery.isLoading ? <p className="text-sm text-stone-300">Cargando himnos...</p> : null}
      {searchQuery.error ? <p className="text-sm text-red-300">Error cargando himnos: {searchQuery.error.message}</p> : null}

      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] border-collapse text-sm">
          <thead>
            <tr className="border-b border-stone-700 text-left text-stone-300">
              <th className="px-3 py-2">#</th>
              <th className="px-3 py-2">Título</th>
              <th className="px-3 py-2">Categoría</th>
              <th className="px-3 py-2">Estado</th>
              <th className="px-3 py-2">Segmentos</th>
              <th className="px-3 py-2">Timeline</th>
              <th className="px-3 py-2">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {searchQuery.data?.length ? (
              searchQuery.data.map((hymn) => (
                <tr key={hymn.id} className="border-b border-stone-800/60">
                  <td className="px-3 py-3 text-stone-200">{hymn.number}</td>
                  <td className="px-3 py-3 text-stone-100">{hymn.title}</td>
                  <td className="px-3 py-3 text-stone-300">{hymn.category}</td>
                  <td className="px-3 py-3 text-stone-300">{hymn.status}</td>
                  <td className="px-3 py-3 text-stone-300">{hymn.segmentCount}</td>
                  <td className="px-3 py-3 text-stone-300">{hymn.timelineCount}</td>
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/admin/hymns/${hymn.id}/edit`}
                        className="inline-flex h-8 items-center rounded-md border border-stone-600 px-3 text-xs text-stone-100 hover:bg-stone-800"
                      >
                        Editar
                      </Link>
                      <Button
                        type="button"
                        size="sm"
                        variant="destructive"
                        disabled={deleteTransition && pendingDeleteId === hymn.id}
                        onClick={() => handleDelete(hymn.id)}
                      >
                        Eliminar
                      </Button>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td className="px-3 py-6 text-stone-300" colSpan={7}>
                  No hay himnos para mostrar.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
