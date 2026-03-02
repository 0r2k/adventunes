import { cache } from "react";

import { createTRPCContext } from "@/server/trpc/context";
import { appRouter } from "@/server/trpc/routers/_app";

export const createCaller = cache(async () => {
  const context = await createTRPCContext();
  return appRouter.createCaller(context);
});
