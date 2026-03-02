# AdvenTunes

Aplicación web + PWA para proyectar himnos en modo diapositivas con 3 modos de reproducción:

- `Solo texto` (navegación manual por flechas/click/teclado)
- `Voz + fondo` (avance automático por marcas de tiempo)
- `Solo fondo` (avance automático por marcas de tiempo)

Incluye CMS admin para crear/editar himnos, segmentos, timeline, categorías, etiquetas e importación/exportación.

## Stack

- Next.js 16 (App Router, React Server Components)
- TypeScript
- Tailwind CSS 4 + shadcn/ui components + Base UI
- Clerk (auth)
- Prisma ORM + Supabase Postgres
- Cloudflare R2 (audio storage)
- tRPC + Server Actions
- Zustand (UI state)
- TanStack Query (filtros dinámicos admin)
- Zod + React Hook Form (validación y formularios)
- Sentry (errores)
- Plausible (analytics)
- Service Worker + manifest (PWA/offline)

## Requisitos

- Node.js 20+
- npm 10+
- Base de datos PostgreSQL (recomendado Supabase)
- Proyecto Clerk
- Bucket de audio en Cloudflare R2 (público o detrás de CDN)

## Variables de entorno

Copia `.env.example` a `.env.local` y completa:

```bash
cp .env.example .env.local
```

Variables principales:

- `DATABASE_URL`, `DIRECT_URL`
- `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`
- `ADMIN_EMAILS` o `ADMIN_USER_IDS`
- `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`, `R2_PUBLIC_BASE_URL`
- opcionales: `NEXT_PUBLIC_PLAUSIBLE_DOMAIN`, `NEXT_PUBLIC_SENTRY_DSN`

## Puesta en marcha

```bash
npm install
npm run prisma:push
npm run db:seed
npm run dev
```

Aplicación: [http://localhost:3000](http://localhost:3000)

## Scripts

- `npm run dev`: desarrollo
- `npm run build`: build de producción
- `npm run start`: correr build
- `npm run lint`: lint
- `npm run typecheck`: chequeo TypeScript
- `npm run test:unit`: unit/integration tests (Vitest)
- `npm run test:e2e`: tests E2E (Playwright)
- `npm run prisma:push`: sincroniza esquema con DB
- `npm run db:seed`: crea categoría por defecto `Himno` + índice trigram

## Flujo de uso

### Público

1. Buscar himnos por número o título.
2. Filtrar por categoría/etiquetas.
3. Abrir himno en modo diapositivas.
4. Elegir modo:
   - `Solo texto`: avance manual.
   - `Voz + fondo` / `Solo fondo`: avance automático según timeline.

### Admin

1. Iniciar sesión en Clerk con usuario admin.
2. Entrar a `/admin`.
3. Crear/editar himnos:
   - segmentos (estrofas/coro)
   - audio por variante
   - timeline por `mm:ss` o `hh:mm:ss`
4. Importar/exportar catálogo:
   - `JSON` completo
   - `CSV` (alta masiva base)

## Modelo de datos principal

- `Category` (default: `Himno`)
- `Tag`
- `Hymn`
- `HymnSegment`
- `HymnAudio`
- `HymnTimeline`
- `UserProfile`

Regla clave: el coro se puede definir una sola vez (`segmentKey`) y reaparecer múltiples veces en `HymnTimeline`.

## Rutas importantes

- `/`: catálogo público
- `/hymns/[id]`: presentación
- `/admin`: panel CMS (protegido)
- `/admin/hymns/new`: nuevo himno
- `/admin/hymns/[id]/edit`: editar himno
- `/admin/taxonomy`: categorías/etiquetas
- `/api/export`: exportación JSON (admin)
- `/api/import/json`: import JSON (admin)
- `/api/import/csv`: import CSV (admin)
- `/api/admin/upload-audio`: upload audio (admin)
- `/api/audio/[audioId]`: entrega audio para reproducción/cache
- `/api/health`: healthcheck

## Offline / PWA

- Instalable como app (manifest).
- Service Worker cachea shell, páginas y audio.
- Al reproducir un himno con audio, el archivo se cachea para reuso.
- Si audio no está disponible offline, el usuario puede seguir en modo texto.

## Personalizar fondos reales

Puedes reemplazar estos archivos en `public/backgrounds/` por imágenes reales (JPG/PNG/SVG):

- `app-shell.svg`: fondo general de toda la app
- `clean-slide.svg`: fondo de diapositiva para tema `CLEAN`
- `classic-slide.svg`: fondo de diapositiva para tema `CLASSIC`

Las rutas están centralizadas en:

- `src/config/backgrounds.ts`

Si cambias nombres/extensiones, actualiza solo ese archivo.

## Testing

Cobertura incluida para:

- parsing/format de timestamps
- selección de diapositiva activa por tiempo
- validación de orden de timeline
- validación de schema de alta/edición
- smoke test E2E de catálogo

## Notas de seguridad

- Middleware `public-first`: catálogo público, admin protegido.
- Server Actions y rutas de mutación validan admin.
- Nunca expongas `R2_SECRET_ACCESS_KEY` en cliente.
