import Link from "next/link";
import { auth } from "@clerk/nextjs/server";
import { UserButton } from "@clerk/nextjs";
import { redirect } from "next/navigation";

import { isAdmin } from "@/lib/auth/admin";
import { AuthSync } from "@/components/layout/auth-sync";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { userId } = await auth();

  // Si no hay usuario, permitimos que el cliente sincronice la sesión (handshake)
  // en lugar de redirigir inmediatamente, lo que causaría un bucle.
  if (!userId) {
    return <AuthSync />;
  }

  const allowed = await isAdmin();
  if (!allowed) {
    redirect("/");
  }

  return (
    <main className="mx-auto w-full max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm uppercase tracking-[0.2em] text-amber-300">Panel admin</p>
          <h1 className="font-serif text-4xl text-stone-100">Gestión de himnario</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <Link href="/admin" className="rounded-md border border-stone-700 px-3 py-2 text-stone-200 hover:bg-stone-800">
            Himnos
          </Link>
          <Link
            href="/admin/taxonomy"
            className="rounded-md border border-stone-700 px-3 py-2 text-stone-200 hover:bg-stone-800"
          >
            Categorías y etiquetas
          </Link>
          <UserButton afterSignOutUrl="/" />
        </div>
      </div>

      {children}
    </main>
  );
}
