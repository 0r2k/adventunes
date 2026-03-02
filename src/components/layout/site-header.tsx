import Link from "next/link";
import { Music2 } from "lucide-react";
import { SignedIn, SignedOut, SignInButton, UserButton } from "@clerk/nextjs";

import { Button } from "@/components/ui/button";

export function SiteHeader() {
  const hasClerk = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY);

  return (
    <header className="sticky top-0 z-40 border-b border-amber-500/30 bg-stone-950/90 backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2 text-stone-100">
          <Music2 className="h-6 w-6 text-amber-400" />
          <span className="font-serif text-xl tracking-wide">AdvenTunes</span>
        </Link>

        <div className="flex items-center gap-3">
          <Link href="/admin" className="text-sm text-stone-300 hover:text-stone-100">
            Admin
          </Link>
          {hasClerk ? (
            <>
              <SignedOut>
                <SignInButton mode="modal">
                  <Button variant="outline" size="sm">
                    Iniciar sesión
                  </Button>
                </SignInButton>
              </SignedOut>
              <SignedIn>
                <UserButton afterSignOutUrl="/" />
              </SignedIn>
            </>
          ) : (
            <Link href="/sign-in" className="text-sm text-amber-300 hover:underline">
              Configurar Clerk
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
