# AI Agent Instructions

These instructions must be followed by any AI agent working on this project to maintain consistency and best practices.

1.  **Use Ready-Made Auth (Clerk)**: Use Clerk for ready-made authentication.
2.  **Use Tailwind and shadcn/ui with Base UI for UI**: Use Tailwind CSS and shadcn/ui along with Base UI for the user interface.
3.  **Use Zustand and Server Components for State**: Manage global state with Zustand and leverage React Server Components.
    *   **3a. Use Tanstack Query**: Use Tanstack Query *only* for dynamic filters, constantly changing data, optimistic mutations, updates without reloading, background re-fetching, and sync between tabs.
4.  **Use tRPC and Server Actions for APIs**: Implement APIs using tRPC and Server Actions.
    *   **4a. Optimistic Updates**: Optimistically update the UI before the Server Function finishes executing using `useOptimistic`.
    *   **4b. Pending States**: Implement `useActionState` for pending states if needed.
5.  **Use Prisma and Supabase**: Use Prisma as the ORM and Supabase as the database/backend.
6.  **Validate with Zod and React Hook Form**: Validate forms and data using Zod and React Hook Form.
7.  **Add Sentry for Error Tracking**: Integrate Sentry for error tracking.
8.  **Use Plausible for analytics**: Use Plausible for privacy-friendly analytics.
9.  **Write a README From Day 1**: Maintain a README from day one explaining how to run the project, what the environment variables are, and the core decisions made.
10. **Keep Folders Clean and Modular**: Keep the folder structure clean and modular.
11. **Add Onboarding and Empty States**: Ensure onboarding flows and empty states are added to improve user experience.
12. **Incremental Static Regeneration (ISR)**: Implement Incremental Static Regeneration when needing to update static content without rebuilding the entire site.

# Architecture Rules (Next.js App Router)

This project follows a strict separation between:

- Server Components
- Server Actions
- Client State
- Server State

The AI agent MUST respect the following rules:

---

## 1. Server Components

Use Server Components for:

- Initial data fetching
- SSR rendering
- Direct database access
- SEO-relevant content

Do NOT use client-side data fetching for initial page render.

---

## 2. Server Actions

Server Actions must:

- Live inside the feature folder (e.g. dashboard/actions.ts)
- Be used for mutations (create, update, delete)
- Contain secure business logic
- Never expose sensitive logic to the client

Do NOT place feature-specific actions inside /lib.

---

## 3. TanStack Query

Use TanStack Query ONLY for:

- Client-side server-state synchronization
- Refetching after mutations
- Cache management
- Background updates
- Dynamic dashboards

Do NOT use TanStack Query for:
- Static pages
- Authentication
- Simple forms followed by redirect
- Data that does not require live sync

---

## 4. Zustand

Use Zustand ONLY for UI state:

- Modals
- Sidebar visibility
- Wizard steps
- UI toggles
- Filters

Never store server data (expenses, budgets, etc.) in Zustand.

---

## 5. Folder Structure Rules

Feature-specific logic must stay inside its feature folder:

app/dashboard/
  page.tsx
  actions.ts

app/onboarding/
  page.tsx
  actions.ts

Shared reusable utilities go in:

lib/

---

The agent must prioritize:
- Server Components first
- Server Actions for mutations
- TanStack Query only when dynamic behavior is required
- Zustand strictly for UI state
