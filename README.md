# Pixelogik

Web platform and CMS for **Pixelogik** — a media production, photography, videography, and AI creatives studio based in Abu Dhabi, UAE.

Built with **Next.js 14 (App Router)**, **TypeScript**, **Tailwind CSS**, **Supabase** (auth & CMS persistence), **Firebase Storage** (media uploads), **Vimeo / HLS** playback, and **GSAP / Framer Motion** animations.

## Getting started

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Configure environment variables**

   Copy `.env.example` to `.env.local` and fill in your credentials:

   ```bash
   cp .env.example .env.local
   ```

   Required variables:
   - `NEXT_PUBLIC_SITE_URL` — Canonical site URL (e.g. `https://pixelogik.ae`)
   - `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Supabase project URL and anon key
   - `NEXT_PUBLIC_FIREBASE_*` — Firebase Storage config for admin media uploads
   - `VIMEO_ACCESS_TOKEN` — Server-side Vimeo token (`video_files` scope) for HLS playback
   - `GOOGLE_SHEETS_WEBHOOK_URL` / `NEXT_PUBLIC_GOOGLE_SHEETS_WEBHOOK_URL` — Apps Script webhook URL for form submissions

3. **Set up Supabase tables & policies**

   Run the SQL scripts in [`supabase/`](./supabase/) inside the Supabase SQL Editor:
   - `supabase/setup_cms.sql` — `page_content` table and RLS policies
   - `supabase/fix_page_content_delete_policy.sql` — Authenticated delete policy for `page_content`
   - `supabase/setup_stories.sql` — `stories` table and RLS policies
   - `supabase/setup_audit_logs.sql` — Optional dedicated `audit_logs` table

4. **Run the development server**

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000) in your browser. Admin CMS routes live under `/admin` (authenticated via `/login`).

## Available scripts

- `npm run dev` — Start the Next.js development server (`0.0.0.0:3000`)
- `npm run build` — Build the production bundle
- `npm run start` — Serve the production build
- `npm run lint` — Run ESLint across the codebase

## Project structure

```
src/
  app/            Routes only: pages, API routes, server actions and admin editors.
                  Folder names here are the page addresses, so renaming one changes a URL.
  components/
    layout/       Header, footer and other site-wide pieces
    shared/       Sections and effects used on more than one page
    ui/           Buttons, selects and modals
    media/        Video players, preloaders and the image lightbox
    home/ about/ services/ projects/ portfolio/ careers/ contact/ legal/ team/
                  Components for that part of the site
    admin/        Components used by the admin area
  data/           Built-in default content
  hooks/          React hooks
  lib/
    cms/          Page content, drafts, audit log and cache refresh
    forms/        Form schemas, validation and Google integrations
    media/        Video helpers
    upload/       Firebase uploads and image compression
    seo/          Metadata and structured data
    links/        Short links and sharing
    text/         Rich text and paste handling
    supabase/     Supabase server and middleware clients
  types/          Shared TypeScript types
public/           Static files. Saved database content links to these by path.
supabase/         SQL scripts to run in the Supabase SQL Editor
docs/             Project notes
```
