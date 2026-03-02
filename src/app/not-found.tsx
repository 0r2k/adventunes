import Link from "next/link";

export default function NotFoundPage() {
  return (
    <main className="mx-auto flex min-h-[50vh] max-w-3xl flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="font-serif text-4xl text-stone-100">Himno no encontrado</h1>
      <p className="text-stone-300">El himno solicitado no existe o todavía no está publicado.</p>
      <Link href="/" className="text-amber-300 hover:underline">
        Volver al catálogo
      </Link>
    </main>
  );
}
