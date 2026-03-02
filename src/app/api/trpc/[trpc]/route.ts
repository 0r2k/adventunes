import { fetchRequestHandler } from "@trpc/server/adapters/fetch";

import { serverEnv } from "@/lib/env/server";
import { createTRPCContext } from "@/server/trpc/context";
import { appRouter } from "@/server/trpc/routers/_app";

const handler = (request: Request) =>
  fetchRequestHandler({
    endpoint: "/api/trpc",
    req: request,
    router: appRouter,
    createContext: createTRPCContext,
    onError: ({ error, path }) => {
      if (serverEnv.NEXT_PUBLIC_APP_URL) {
        console.error(`tRPC failed on ${path ?? "unknown-path"}:`, error.message);
      }
    },
  });

export { handler as GET, handler as POST };
