import { createTRPCRouter } from "@/server/trpc/trpc";
import { hymnRouter } from "@/server/trpc/routers/hymn";

export const appRouter = createTRPCRouter({
  hymn: hymnRouter,
});

export type AppRouter = typeof appRouter;
