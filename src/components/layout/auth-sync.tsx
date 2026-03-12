"use client";

import { useAuth } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export function AuthSync() {
  const { isSignedIn, isLoaded } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (isLoaded) {
      if (isSignedIn) {
        // Verificar si ya intentamos refrescar la sesión recientemente para evitar bucles
        const lastSync = sessionStorage.getItem("auth_sync_attempt");
        const now = Date.now();
        
        if (!lastSync || now - parseInt(lastSync) > 5000) {
          sessionStorage.setItem("auth_sync_attempt", now.toString());
          // Si el cliente está autenticado, refrescamos la página
          // para que el servidor (Layout) reconozca la cookie de sesión.
          router.refresh();
        } else {
          console.warn("AuthSync: Detectado posible bucle de sincronización. El middleware podría no estar pasando la sesión.");
        }
      } else {
        // Si no está autenticado ni en cliente, redirigir al login
        router.push("/sign-in?redirect_url=/admin");
      }
    }
  }, [isLoaded, isSignedIn, router]);

  return (
    <main className="mx-auto flex min-h-[50vh] w-full max-w-7xl items-center justify-center px-4 py-8">
      <p className="animate-pulse text-stone-400">Sincronizando sesión...</p>
    </main>
  );
}
