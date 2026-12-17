# SnapCut AI

SnapCut AI removes image backgrounds in your browser. Upload an image, preview the result, and download it as a transparent PNG.

## Features

- AI-powered, in-browser background removal
- Image upload with progress feedback
- Before-and-after preview
- Transparent PNG downloads
- User accounts and processing history
- Responsive interface

## Tech stack

- [TanStack Start](https://tanstack.com/start) and React
- TypeScript and Vite
- Tailwind CSS
- Supabase Auth, database, and storage
- `@imgly/background-removal` for image processing

## Getting started

### Requirements

- Node.js 22.12 or later
- npm
- A Supabase project

### Install

```bash
git clone https://github.com/atharvagawade3008/swiftcut-img.git
cd swiftcut-img
npm install
```

### Configure environment variables

Create a `.env` file in the project root and add your Supabase project values:

```dotenv
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-publishable-key

SUPABASE_URL=https://your-project.supabase.co
SUPABASE_PUBLISHABLE_KEY=your-publishable-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

The `VITE_` variables are used by the browser client. Keep `SUPABASE_SERVICE_ROLE_KEY` server-side only; never expose it with a `VITE_` prefix or commit it to source control.

### Run locally

```bash
npm run dev
```

Open the local URL printed by Vite.

## Available scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Create a production build |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run ESLint |

## Project structure

```text
src/
  components/       Shared UI components
  integrations/     Supabase clients and auth integration
  lib/              Image processing and application utilities
  routes/           Application pages and API routes
supabase/           Supabase configuration and setup SQL
drizzle/            Database schema and migrations
```

## Deployment

Build the application with `npm run build`. When deploying, configure the same environment variables in your hosting provider and keep the service-role key in server-only settings.
