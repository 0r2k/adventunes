import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

const isProtectedRoute = createRouteMatcher(["/api/admin(.*)", "/api/import(.*)", "/api/export(.*)"]);

export default clerkMiddleware(async (auth, request) => {
  // console.log("Middleware running for:", request.url);
  const { searchParams } = new URL(request.url);
  // Permitir el handshake de autenticación (cuando Clerk redirige con el token)
  // para que el cliente pueda sincronizar la sesión.
  const isHandshake = searchParams.has("__clerk_db_jwt");

  if (isProtectedRoute(request) && !isHandshake) {
    await auth.protect();
  }
});

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
