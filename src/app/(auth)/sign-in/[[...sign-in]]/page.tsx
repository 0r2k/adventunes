import { SignIn } from "@clerk/nextjs";

export default function SignInPage() {
  if (!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) {
    return (
      <main className="mx-auto flex min-h-[70vh] w-full max-w-7xl items-center justify-center px-4 py-10 text-center">
        <p className="max-w-md text-stone-300">
          Clerk no está configurado todavía. Agrega las llaves en `.env.local` para habilitar inicio de sesión.
        </p>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-[70vh] w-full max-w-7xl items-center justify-center px-4 py-10">
      <SignIn />
    </main>
  );
}
