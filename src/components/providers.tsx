"use client";

import { ClerkProvider } from "@clerk/nextjs";
import PlausibleProvider from "next-plausible";

import { clientEnv } from "@/lib/env/client";
import { ServiceWorkerRegister } from "@/features/pwa/sw-register";
import { TRPCReactProvider } from "@/trpc/react";

export function AppProviders({ children }: { children: React.ReactNode }) {
  const publishableKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;

  const core = (
    <PlausibleProvider
      domain={clientEnv.NEXT_PUBLIC_PLAUSIBLE_DOMAIN ?? ""}
      enabled={Boolean(clientEnv.NEXT_PUBLIC_PLAUSIBLE_DOMAIN)}
      trackOutboundLinks
    >
      <TRPCReactProvider>
        <ServiceWorkerRegister />
        {children}
      </TRPCReactProvider>
    </PlausibleProvider>
  );

  if (!publishableKey) {
    return core;
  }

  return (
    <ClerkProvider publishableKey={publishableKey}>
      {core}
    </ClerkProvider>
  );
}
