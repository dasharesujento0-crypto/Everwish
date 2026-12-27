# EVERWISH · New Year wishing tree

*Every wish deserves a little magic.*

People plant a 3D wishing tree, share its link, and friends leave wish tags, ribbons, scarves,
flowers, cookies, presents or a pretend money envelope, each with a message.
Dark mode shows a glowing night tree; light mode shows the same tree in daylight.
Messages stay sealed until **January 1, 2027, 12:00 AM Philippine time**. No accounts.

React + Vite · Three.js · Supabase · Cloudflare Workers. All on free plans.

## Before you deploy: turn on treats (GCash, Maya, GoTyme)

Your GCash and Maya numbers are already in `src/config/site.js`. GoTyme is hidden until you add
your **GoTyme account number** (shown in the GoTyme app; it is not your mobile number) or a QR.
`receiver` is the name shown to supporters. QR pictures are optional but easier for them:

1. In your wallet app, open your **receive** QR and save the picture.
2. Put it in the `public` folder, e.g. `public/gcash-qr.png`.
3. Write the path: `gcash: { qr: '/gcash-qr.png', number: '' }`. Same for `maya` and `gotyme`.

Then scan each QR (or try each number) with another phone and check the right name appears.

**Share only the QR or number.** Nobody needs your password, MPIN or OTP, including this site.
Treat anyone who asks for one as a scammer. Check your wallet's rules on receiving money
from the public.

Your Facebook, email and phone number are in `contact` in the same file and are **public**
once the site is live. Delete any line's value (`phone: ''`) to hide it. Anything committed to
a public GitHub repository is visible too.

### Confirming a supporter

The site cannot see your wallet, so you confirm each treat yourself:

1. Supabase > **Table Editor > supporters**. Find the new row.
2. In your wallet app, check the money arrived with the same amount and reference number.
3. Set `approved` to true (optionally type a `reply`). Delete rows that are fake.

The supporter then gets a welcome popup on the device they used, and their message appears
on the wall if they allowed it. You get no notification, so check the table now and then.

## 0. Try it on your computer

Install [Node.js](https://nodejs.org) 22 or newer, unzip, open the `everwish` folder in VS Code,
open a terminal and run:

    npm install
    npm run dev

Without Supabase keys it runs in **demo mode** (yellow banner): everything stays in your
browser and links do not work for other people.

## 1. Supabase

1. https://supabase.com > **New project** (Singapore region is closest to the Philippines).
2. **SQL Editor > New query**.
   - If you ran ANY earlier version's SQL in this project: run all of `supabase/reset.sql` first.
     **It deletes all EVERWISH data.**
   - Then run all of `supabase/schema.sql`, then `supabase/update.sql`. You should see "Success".
3. Copy the **Project URL** and **Publishable key** (`sb_publishable_...`) from **Connect** or
   **Project Settings > API Keys**.
4. Copy `.env.example` to `.env.local` and fill in both:

       VITE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
       VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...

**Never** use the secret or service_role key. No Google or email sign-in setup is needed.

Run `npm run dev` again. The yellow banner should be gone.

## 2. GitHub

New project: create an **empty** repository at https://github.com/new, then in the folder:

    git init
    git add .
    git commit -m "EVERWISH wishing tree"
    git branch -M main
    git remote add origin https://github.com/YOUR-USERNAME/everwish.git
    git push -u origin main

Already pushed the first version? Delete the old files in your repository folder (keep the
hidden `.git` folder and `.env.local`), copy the new files in, then:

    git add -A
    git commit -m "Magical wishing tree"
    git push

Check that `.env.local` does not appear on GitHub.

## 3. Cloudflare Workers

`wrangler.jsonc` is already set up for a Worker named `everwish`.

1. https://dash.cloudflare.com > **Workers & Pages** > your `everwish` Worker (or create one from your
   GitHub repository).
2. Build command: `npm run build` · Deploy command: `npx wrangler deploy`
3. **Build** variables: `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`.
4. Push to GitHub. Cloudflare builds and deploys by itself.

## Updating an existing site

1. Supabase > SQL Editor: run all of `supabase/update.sql` (keeps your data). **Do this first.**
2. Push the new files to GitHub.

New project: run `schema.sql`, then `update.sql`.

## 4. Test before sharing

- [ ] Plant a tree on your phone and save the secret link
- [ ] Open the share link in a private window; leave a few different gifts
- [ ] Visitors see names only; tapping shows "Sealed"
- [ ] Open the secret link: names show, messages show "Sealed"
- [ ] **Test the opening:** Supabase > Table Editor > `app_settings` > set `unlock_at` to a
      time in the past, refresh, check the messages appear, then **set it back** to
      `2027-01-01 00:00:00+08`. Do this before real people use the site.
- [ ] On Support, submit a test treat, set `approved` to true, reload: the welcome appears.
      Delete the test row afterwards
- [ ] Scan each wallet QR with another phone
- [ ] Switch light and dark with the sun/moon button
- [ ] Send the share link in Messenger and check the preview title

## Good to know

- **The access code (or secret link) is the only key.** Nobody can recover it, including you. The
  browser that planted the tree also remembers it.
- Comments on Support appear right away. To remove one, set `hidden` to true or delete the row
  (Table Editor > comments).
- Each tree's preview photo is in `tree_previews`; delete a row to remove an abusive one.
- As the site admin you can see messages in the Supabase dashboard, even before January 1.
  Don't read them; your privacy page says who can.
- To remove an abusive tree or wish, delete its row in Table Editor.
- Free Supabase projects pause after about a week of low activity. There are no automatic backups.
- Spam protection is rate limits, a hidden bot trap and owner deletion. No CAPTCHA.
- A tree holds 200 gifts; it shows up to 60 hanging and 32 resting at once.
- Each tree link has its own preview photo. Facebook remembers previews; refresh one at
  https://developers.facebook.com/tools/debug/
- Have someone check the Filipino text (`src/locales/fil.json`). The privacy and terms pages
  are starting drafts, not legal advice.

## Where things are

    src/tree/         the 3D tree (WishingTree.jsx), gift models (Gifts.jsx) and shape
    src/pages/        Home, Create, Tree (friends), Support (payments), Legal
    src/config/       wallets, contact links, gift list, treat prices, color choices
    src/locales/      all interface text
    supabase/         schema.sql (rules) and reset.sql
    worker/           link previews (Cloudflare Worker)
    tests/            database security tests (npm test)
