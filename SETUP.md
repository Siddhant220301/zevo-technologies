# Zevo website: setup guide

Everything you need to connect the website and its admin panel to a new, free
Supabase project, put it live on Vercel, and look after it afterwards. Follow
the parts in order; each one ends with a check so you know it worked.

> Never paste your **secret key**, database password or admin password into a
> chat, an email or a file you commit. They go only into `.env.local` on your
> computer and into Vercel's Environment Variables.

---

## How it fits together

| Where | What it is |
| --- | --- |
| `https://www.zevotechnologies.com` | The public website, hosted on **Vercel**. A push to the `main` branch on GitHub puts a new version live. |
| `/admin` | The admin panel: pages, enquiries, analytics, navigation, theme and the 3D cubes, media, SEO. |
| **Supabase** | The database behind the admin panel: your pages, settings, enquiries, uploaded pictures and the admin login. |

The admin panel works in one of three ways, chosen automatically:

1. **Supabase mode** (the live site): Supabase is connected. Edits are saved in Supabase and appear on the website straight away.
2. **Local mode** (your computer only, no Supabase settings): edits are saved in the `.cms-data` folder. Handy for trying things out.
3. **Not connected** (Vercel without Supabase settings): the website shows its built-in content, and `/admin` explains how to connect Supabase.

---

## Part 1 · Create the Supabase account and project (about 5 minutes)

1. Open <https://supabase.com> and press **Start your project**. Sign up with the
   **new email address** you want to use (not the old account). Confirm the
   email Supabase sends you.
2. Supabase asks you to create an **organization**: any name (for example
   *Zevo Technologies*), plan **Free**. No card is needed.
3. Press **New project** and fill in:
   - **Name:** `zevo-website`
   - **Database password:** press **Generate a password** and save it in your
     password manager. The website never needs it; it is only for emergencies.
   - **Region:** **South Asia (Mumbai)**, closest to your visitors in India.
   - Leave everything else as it is and press **Create new project**.
4. Wait until the project shows as ready (one or two minutes).

**Check:** the project's home page opens without a "setting up" notice.

---

## Part 2 · Create the tables (2 minutes)

1. In the left menu open **SQL Editor** and press **New query** (or **+**).
2. On your computer open `zevo-next/supabase/setup.sql`, select everything
   (Ctrl+A), copy it and paste it into the SQL Editor.
3. Press **Run** (or Ctrl+Enter).

**Check:** the result says *Success. No rows returned*. In **Table Editor** you
now see tables such as `pages`, `page_sections`, `site_settings` and
`enquiries`, and under **Storage** a bucket called `cms-media`.

The script is safe to run again at any time (after an update of the file, for
example): it only adds what is missing and never deletes content.

---

## Part 3 · Copy the project's address and keys (3 minutes)

In Supabase open **Project Settings → API Keys** (the **Connect** button at the
top of the dashboard shows the same values). You need three things:

| Value | Where | Looks like |
| --- | --- | --- |
| Project URL | **Connect** button, or **Project Settings → Data API** | `https://abcdefghijk.supabase.co` |
| Publishable key | **Project Settings → API Keys → Publishable key** | `sb_publishable_...` |
| Secret key | **Project Settings → API Keys → Secret keys** (press the eye to reveal, then copy) | `sb_secret_...` |

The **publishable** key is meant to be public: it can only do what the
database's safety rules allow. The **secret** key can do anything, so it stays
on the server: never in a `NEXT_PUBLIC_` variable, never in a chat.

Now put them on your computer:

1. In the `zevo-next` folder, open `.env.local` (if it does not exist, copy
   `.env.example` and rename the copy to `.env.local`).
2. If it still holds values from the **old** Supabase account, replace them, and
   delete the old-style lines `NEXT_PUBLIC_SUPABASE_ANON_KEY` and
   `SUPABASE_SERVICE_ROLE_KEY` if they are there.
3. Fill in:

   ```
   NEXT_PUBLIC_SUPABASE_URL=https://abcdefghijk.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
   SUPABASE_SECRET_KEY=sb_secret_...
   ```

4. Save the file. (`.env.local` is ignored by git, so it is never uploaded.)

---

## Part 4 · Copy the content in and create your admin login (3 minutes)

The easiest way does both in one command.

1. Add your admin login to `.env.local` (use the email you want to sign in with
   and a long password, at least 8 characters):

   ```
   ADMIN_EMAIL=you@example.com
   ADMIN_PASSWORD=a-long-password-you-will-remember
   ```

2. Open a terminal in the `zevo-next` folder and run:

   ```
   npm run seed
   ```

   It creates your login, marks it as an admin, and copies the website's
   content into Supabase: your local edits from `.cms-data/cms.json` if you
   have any, otherwise the built-in content.

   - `npm run seed -- --defaults` copies the built-in content even if you have local edits.
   - `npm run seed -- --force` copies again when Supabase already has pages (pages with the same address are replaced).

3. You may now delete the `ADMIN_EMAIL` and `ADMIN_PASSWORD` lines from
   `.env.local`; they are only used by this command.

**Good to know**

- Pictures you uploaded in local mode stay on your computer and are not copied.
  Upload them again in **Admin → Media Library**.
- Your local theme currently shows **one animation on every visit (Cyber
  Vortex)**. To have a different animation on every refresh instead, open
  **Admin → Theme & Cubes → Small Cubes**, press **Use the rotation**, choose the
  animations under **Animations in the rotation**, then **Save & Publish**.

**Another way to make the login** (instead of step 1): in Supabase open
**Authentication → Users → Add user → Create new user**, enter the email and
password, tick **Auto Confirm User**, press **Create user**, then run this in
the **SQL Editor** (with your email):

```sql
select public.make_cms_admin('you@example.com');
```

---

## Part 5 · Check the setup (1 minute)

```
npm run check:supabase
```

It tests the connection, tables, content, admin list, storage bucket and
safety rules, and tells you exactly what to fix next to every ✖. Run it again
until it ends with **✔ Supabase is ready**.

---

## Part 6 · Switch off public sign-ups (1 minute)

Only you should have a login. In Supabase open **Authentication → Sign In /
Providers** and switch **Allow new users to sign up** off, then **Save**.
(Nobody else could edit anything even if they signed up, but there is no reason
to allow it. The check in Part 5 reminds you if this is still on.)

---

## Part 7 · Try it on your computer (5 minutes)

```
npm run dev
```

Open <http://localhost:3000/admin>, sign in with your admin email and password,
change a word on a page, press **Save & Publish**, then open
<http://localhost:3000> and see the change.

---

## Part 8 · Put it live on Vercel (10 minutes)

1. Open <https://vercel.com>, your project for zevotechnologies.com, then
   **Settings → Environment Variables**.
2. Add each of these (environment **Production**; tick **Preview** too if you
   use preview links). If a variable already exists from the old Supabase
   account, **edit** it to the new value instead of adding a second one:

   | Name | Value |
   | --- | --- |
   | `NEXT_PUBLIC_SUPABASE_URL` | the Project URL |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | the publishable key |
   | `SUPABASE_SECRET_KEY` | the secret key (mark it **Sensitive**) |
   | `CRON_SECRET` | any long random text (see below) |
   | `RESEND_API_KEY` *(optional)* | to also get every enquiry by email |
   | `ENQUIRY_FROM` *(optional)* | the sender, once your domain is verified in Resend |
   | `ENQUIRY_TO` *(optional)* | where enquiry emails go (default: the email in Admin → Nav & Footer) |

   Delete `NEXT_PUBLIC_SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY` if
   they are left over from the old account.

   To make a random `CRON_SECRET`, run this in a terminal and copy the result:

   ```
   node -e "console.log(require('crypto').randomBytes(24).toString('hex'))"
   ```

3. Settings only reach the site with a **new deployment**: push your work to
   `main`, or in Vercel open **Deployments**, press **⋯** on the latest one and
   **Redeploy**.
4. When the deployment is ready, open
   <https://www.zevotechnologies.com/admin> and sign in.

**Check:** edit something small, **Save & Publish**, open the live page: the
change is there. Send a test enquiry from the contact form: it appears in
**Admin → Enquiries**.

---

## Using the admin panel day to day

| Screen | What you do there |
| --- | --- |
| **Pages** | Every page of the site. Create, duplicate, publish or unpublish, delete. |
| **Page editor** | Edit sections, drag to reorder, the eye icon hides or shows a section, **History** brings back an earlier version. A section you add to a live page starts **hidden**: write its text, then press the eye icon to show it. |
| **Enquiries** | Every lead from the website. Move it through New → Contacted → Qualified → Won, set priority, value and follow-up date, keep notes (Ctrl+S saves), log calls by hand, export a CSV for Excel. |
| **Analytics** | Visits, pages, devices and which cube faces people explore. |
| **Nav & Footer** | Logo, menu links, header button, contact details, WhatsApp number, social links. |
| **Theme & Cubes** | Colours for light and dark sections, the big die's faces and motion, the small cubes, and **which animations take part in the rotation** (a different one on every visit). |
| **Media Library** | Upload pictures (up to 10 MB) and videos (up to 25 MB). Every file needs alt text. |
| **SEO & Redirects** | Titles and descriptions for Google, and redirects from old addresses to new ones (they start working within a minute). |

Screens that hold unsaved changes say so next to **Save & Publish**, and the
browser asks before you close the tab.

---

## The free Supabase plan: what to know

- **Pausing.** A free project that is not used for a week is paused. The site
  prevents this: Vercel calls `/api/cron/keepalive` every day at 09:00 India
  time (set in `vercel.json`, protected by `CRON_SECRET`). It also removes
  visit records older than 180 days so the database stays small. If the
  project ever is paused, open the Supabase dashboard and press **Restore**.
- **Limits.** 500 MB of database, 1 GB of file storage and 5 GB of downloads a
  month. Pages and enquiries are tiny; pictures and videos use the space, so
  keep videos short and compressed.
- **Backups.** The free plan does not keep backups for you. Export your
  enquiries now and then (**Admin → Enquiries → CSV**). Your pages also stay in
  your local `.cms-data` folder if you edit locally.
- **Projects.** An account gets two free projects.

---

## Troubleshooting

| What you see | What to do |
| --- | --- |
| `/admin` says **Connect Supabase** on the live site | The Vercel variables are missing or were added without a new deployment. Check Part 8, then redeploy. |
| **Signed in, but not an admin** | Run `select public.make_cms_admin('you@example.com');` in the SQL Editor with the exact email you sign in with. |
| **Invalid login credentials** | Check the email and password. To set a new password: Supabase → **Authentication → Users** → your user → **⋯** → **Send password recovery**, or delete the user and create it again (Part 4). |
| An edit does not show on the site | Press **Save & Publish**; check the page is **Published** on the Pages screen; reload the page. |
| A new section does not show | New sections on live pages start hidden: press the eye icon in the page editor. |
| Uploads fail | Pictures up to 10 MB (JPG, PNG, WebP, AVIF, GIF), videos up to 25 MB (MP4, WebM). Run `npm run check:supabase` to test the storage bucket. |
| The contact form says it could not save | `SUPABASE_SECRET_KEY` is missing or wrong in Vercel. Visitors are offered WhatsApp and email meanwhile, so no lead is lost. |
| Supabase shows **Project paused** | Press **Restore project** in the Supabase dashboard; check that `CRON_SECRET` is set in Vercel. |
| Anything else | Run `npm run check:supabase`: it names the problem and the fix. |

---

## Local mode (working without Supabase)

Remove or comment out the three Supabase lines in `.env.local` and run
`npm run dev`. The first visit to <http://localhost:3000/admin> asks you to
create a local admin (email and password, stored only on your computer).

- Content is saved in `zevo-next/.cms-data/cms.json`, with the previous version
  kept as `cms.json.bak`. The folder is ignored by git.
- Uploaded files go to `public/uploads` and are shown by `npm run dev`.
- `npm run seed` copies local edits into Supabase later (Part 4).
