# Zevo Technologies website

The website at <https://www.zevotechnologies.com> and its admin panel (`/admin`).
Built with Next.js, hosted on Vercel, content in Supabase.

**Setting it up or connecting a new Supabase project: read [SETUP.md](SETUP.md).**

## Everyday commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Runs the site on your computer at <http://localhost:3000> (admin at `/admin`). |
| `npm run check:supabase` | Checks the Supabase connection and setup and says what to fix. |
| `npm run seed` | Copies the content into Supabase and creates the admin login (see SETUP.md). |
| `npm run lint` | Checks the code for mistakes. |
| `npm run build` | Builds the site the way Vercel does. |

A push to the `main` branch puts a new version live.

## Where things are

| Path | What it holds |
| --- | --- |
| `src/app` | Pages and routes, including the admin panel (`src/app/admin`) |
| `src/components` | The website's sections; `components/admin` for the admin panel |
| `src/lib/cms` | Reading and saving content (Supabase or local files), checks, SEO |
| `supabase/setup.sql` | The database setup to run in Supabase's SQL Editor |
| `scripts` | The seed and check commands |
| `.env.example` | The settings to put in `.env.local` and in Vercel |
