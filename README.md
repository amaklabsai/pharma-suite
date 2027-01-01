# DawaReady: pharmacy pages for Uttar Pradesh

A public page for each retail pharmacy: drug licence, registered pharmacist, weekly stock list and a printed counter sign, with a dashboard to keep it up to date.

Started as a copy of `pharmacy-app-new` (commit `f6aa7f8`), which stays as it was. This copy serves many pharmacies instead of one.

## Run it

```
npm install
npm run dev -- -p 3108
```

For sign-in, first copy `.env.example` to `.env.local` and fill in both values. Everything else works without them. On Vercel or another host, add the same two values as environment variables and deploy again: they are read when the app is built, so an earlier deployment doesn't pick them up.

| Address | What it is |
| --- | --- |
| `/` | The landing page: what it does, plans and prices, how to reach you, and any pharmacies tried out in this browser |
| `/start` | Try setting up a pharmacy, kept in this browser only |
| `/privacy` | DawaReady's privacy policy. Each pharmacy has its own under `/site/<address>/policies` |
| `/signin` | Owners and staff sign in with an emailed code |
| `/pharmacies` | The signed-in person's pharmacies, and joining one that invited them |
| `/pharmacies/new` | Start a pharmacy on Starter. "Start free" on the landing page leads here, through sign-in |
| `/pharmacies/<address>` | Today: what to do next, confirming the stock list, the latest activity and the rules ahead. The same dashboard as the sample's |
| `/pharmacies/<address>/questions` | Questions and complaints from its public page. Growth and Pro |
| `/pharmacies/<address>/orders` | Delivery orders with their prescriptions. Anyone there can reject one, only the pharmacist can approve. Each approved order has a cash memo at `/orders/<id>`. Pro |
| `/pharmacies/<address>/stock` | Its stock list: add, edit, upload a CSV file from any billing software, and confirm it against the shelf. Owners and staff |
| `/pharmacies/<address>/stock/history` | Every file uploaded and every check, to print or show an inspector. The list from each day's last check can be downloaded for a year |
| `/pharmacies/<address>/store` | Its store and licence details. Owners edit, staff read |
| `/pharmacies/<address>/pharmacist` | Its registered pharmacist, with the photo |
| `/pharmacies/<address>/qr` | The counter QR code, to download or print as an A4 sign at `/qr/sign` once the page is live. Its address is `BUSINESS.url` and never changes |
| `/pharmacies/<address>/audit` | The yearly check of 13 dark patterns. Owners tick and sign, staff read. Pro |
| `/pharmacies/<address>/activity` | Who changed what |
| `/pharmacies/<address>/people` | Publishing the page or taking it offline, the package, and people. Owners invite and remove staff, and mark the pharmacist |
| `/admin` | For platform admins: every pharmacy, with those waiting to be checked first, who owns it, its plan, and which renewals are due |
| `/admin/new` | Create a pharmacy and invite its owner |
| `/admin/prices` | Set the plan prices on the home page, and see past changes |
| `/admin/medicine-list` | Replace the list that suggests medicines in every pharmacy's stock form |
| `/admin/<address>` | Change its plan, invite or remove people, approve it or send it back, switch on its own web address, note the price you agreed (its owner can't see this), take its page down, see its history |
| `/medicine-terms` | The terms for medicine suggestions, with the SNOMED CT notice |
| `/site/<address>` | A published pharmacy's public page, with `/medicines` and `/policies`, and `/inquiry` and `/order` when its package includes them |
| `<address>.dawaready.com` | The same public page at the pharmacy's own short address, once an admin switches it on. Growth and Pro |
| `/site/<address>/dashboard` | The sample's dashboard, which keeps everything in the browser. For a published pharmacy it leads to the real one |
| `/site/kashi-medicos` | The sample. Everything in it is made up, and the page says so |

In development, add `?data=worst`, `empty`, `one` or `huge` to try difficult data.

## Rules the code keeps

- An empty string means the owner has not given that detail. Pages show "Not provided". Nothing is filled in for them.
- A page is a draft until `missingDetails` in `src/lib/disclosures.ts` returns nothing. A draft's counter sign can't be printed.
- A page first goes live when a platform admin approves it. After that its owner publishes and takes it down freely. Changing the name, licence, holder or address puts it back on the admin's list; the page stays up meanwhile, unless the admin sends it back.
- Only a named person confirming the list moves the public stock date. Editing or importing does not.
- A stock file is never guessed at. Rows without a schedule, category, stock status or MRP are left out, with the reason. The person sees which heading holds what before it is read, and "Rate" is never taken for the selling price.
- Questions open only when a complaints contact is named. Delivery also needs a pharmacist, district, prescription email and return policy.
- Only an approval signed by the registered pharmacist lets a delivery order through.

## Database

The tables and access rules are in `supabase/migrations`, in the order they must run. Sign-in, people, store and pharmacist details, stock, publishing, the public page, questions, orders, the yearly audit and the activity list use them.

They are live in the Supabase project `PHARMA-india` (Mumbai). Never edit a file that is already live: add a new one, test it, then apply it.

`npm run test:db` builds them in a throwaway local database and acts as a visitor, staff, an owner, a pharmacist, an admin and another pharmacy's owner, each trying what they should not be able to do. Run it after any change there.

- Every row belongs to one pharmacy, and people see only their own.
- Load public pages without a session, through `src/lib/public-pharmacy.ts`. A signed-in person can't read another pharmacy, even a live one.
- A draft, a page taken down and an address nobody uses all look the same to a visitor.
- The public page's details arrive first and its stock follows in the same response. `PUBLIC_MEDICINE_COLUMNS` lists what visitors may read; a test compares it with the access rules.
- `missing_details` in the access rules and `missingDetails` in `src/lib/disclosures.ts` are the same list. Change both; a test compares them.
- `src/lib/details.ts` maps the form fields to their columns. A refused save changes no rows and gives no error, so check the rows that come back.
- `src/lib/medicines.ts` does the same for stock, and puts the database's stock rules into plain words. A test checks that no column or rule is left out.
- `import_stock` saves a whole stock file or none of it, and removes only the medicines the person was shown. A code or medicine that changed meanwhile stops it.
- `stock_updates` keeps every file and check. Only `import_stock` and `confirm_stock` write to it. Its `matching` column holds how a file was read, so the next one with the same headings needs no matching.
- `src/lib/stock-file.ts` turns a file into headings and rows and matches the headings; `src/lib/csv.ts` turns those into medicines.
- The medicine form suggests brands through `suggest_medicines`, which only people who work at a pharmacy can call, once its owner has accepted the terms. Nobody can read the list's table.
- The list is Common Drug Codes for India by C-DAC, CC BY 4.0, for use within India. Keep the credit under the suggestions, and keep the package and its contents out of this repository. It contains SNOMED CT terms, which need a SNOMED CT affiliate licence.
- That licence asks for a sub-licence for each pharmacy, a register of them, a fixed notice and a yearly usage report. The terms and notice are in `src/lib/medicine-terms.ts` and shown at `/medicine-terms`. When the terms change, raise `TERMS_VERSION` there and `private.medicine_terms_version()` in a new migration, and every owner is asked again. The register is downloaded at `/admin/medicine-list`.
- `src/lib/medicine-list.ts` turns the package into rows and gives salts their Indian names. A new list is sent in parts from the admin's browser and replaces the old one only when all of it has arrived.
- Choosing a suggestion never fills in the price, pack, expiry, stock, type or sale rule, except that pregabalin is always H1. For other Schedule H1 salts the form only says to check the pack.
- Don't name a column `columns`, `select`, `order`, `limit` or `offset`: they mean something else in the data address, so a filter on them is ignored without an error.
- A hospital pharmacy's owner can show the company, PTR and PTC. PTR is what the store paid. PTC is the selling price, so there is no separate field for it, and the column `ptc` is not used.
- Pharmacist photos are public files under `<pharmacy id>/`. Replacing one uploads a new file, then removes the old one.

### Customers' details

- The forms call `submit_inquiry`, `submit_order` and `withdraw_inquiry` from the customer's own browser (`src/lib/customer-forms.ts`), never from our server. The limits on sending count internet addresses, and ours would count everyone as one.
- Limits, in `20261231182622_customer_forms.sql`: 5 messages a day from one phone number to a pharmacy, 60 an hour and 300 a day to a pharmacy, and 20 an hour from one internet address. The database refuses the rest in words the form shows.
- `open_forms` says which forms are open. They close the day a paid plan ends; the page stays up for 30 more days, and staff can still answer what came in.
- A prescription is uploaded after its order is saved, to a path only that order knows, once and within an hour. Without it the order can't be approved.
- Withdrawing consent wipes the person's details at once. The reference and time stay as proof.
- `private.delete_old_details` runs every night through `pg_cron` and deletes questions a year old. Orders and prescriptions must be kept five years, so the first are due in 2032. Deleting them, files included, still has to be written before then.
- Nobody is emailed or called automatically, neither staff about a new order nor customers about a decision.

### The home page

- `src/lib/business.ts` holds the name, WhatsApp number, phone, email and hours shown on it. Blank ones are left out, and with no way to reach you the contact section and "Ask" buttons are left out too.
- An admin sets the prices at `/admin/prices`. Each change is a new row in `price_lists`, so the older ones are the history. The home page is kept ready-made and drawn again on each change, so building the site needs the database, with that table in it.
- `src/lib/plans.ts` holds what each plan includes, and the rules for prices, which the table repeats. List only what a published pharmacy can use today. Hospital prices work but aren't listed yet. Not built: public pages in Hindi. Add a pharmacy's own web address to Growth once the DNS records below are in place.
- Nothing is sold online. An owner starts on Starter, which is free and never ends. For Growth and Pro they ask, and an admin sets the plan and its last paid day.

### Facebook and Instagram ads

- `src/lib/ad-measure.ts` tells Meta that an ad worked. It is off now, because Meta restricts `Lead` for this dataset (1220779680481651, labelled as health). To switch it on, put the ID in `metaPixel` in `src/lib/business.ts`.
- It asks first, and only people whose link has `fbclid` or `utm_source=meta`. It sends two events, with no details: `PageView` on the home page and `Lead` when someone starts a pharmacy.
- Keep it off every pharmacy's page and dashboard. Those pages promise their customers no trackers.
- In Events Manager, leave automatic advanced matching and events without code off. To try it, open `https://dawaready.com/?utm_source=meta`.
- `src/app/privacy/page.tsx` is DawaReady's own policy. Change it, and its date, whenever what the app keeps or sends changes.

### Search engines and shared links

- Pages ask not to be listed unless they say otherwise (`robots` in `src/app/layout.tsx`). Only the home page does, and `src/app/sitemap.ts` lists the same pages. The sample must never be listed: its licence numbers are made up.
- Before pharmacies' pages are listed, each needs one preferred address, because the same page can open at `/site/<address>` and at `<address>.dawaready.com`.
- `src/app/page.tsx` also describes the business and its prices for search engines. Keep that to what the page shows.
- `public/share.png` is the picture shown when the home page is shared. It repeats the heading, so draw it again if that changes.
- `vercel.json` runs the app in Mumbai, next to the database.

### A pharmacy's own web address

- `next.config.ts` opens `<address>.dawaready.com` as `/site/<address>`, for the public pages only. Everything else there leads to dawaready.com, so nobody signs in on a pharmacy's address, and the session cookie must never be shared with them.
- It works while an admin has switched it on, Growth or Pro is paid, and the page is live. Otherwise it leads to `/site/<address>`. Print that one on signs: it never stops.
- `RESERVED_SLUGS` in `src/lib/slug.ts` and `slug_reserved` in the database are the same list. Change both.
- Once, on the host: a wildcard domain `*.dawaready.com` with its certificate, and the DNS records it asks for. The app must be given the address the visitor used, in the `Host` header.
- To try it on your computer, build with `NEXT_PUBLIC_TEST_URL=http://localhost:3108`, then open `http://<address>.localhost:3108`.

## Sign-in

Someone enters their email and gets a code. If a pharmacy invited that address they join it, otherwise they can start their own, up to 3 for each person (`start_pharmacy`). The database decides who can do what; hiding a button is only for convenience.

- `src/middleware.ts` renews the session on `/signin`, `/pharmacies` and `/admin` only. Each page under `/pharmacies` must call `openPharmacy` from `src/lib/pharmacy.ts` itself and show nothing without a membership, and each page under `/admin` must call `requireAdmin` from `src/lib/admin.ts`. A layout is not a guard.
- Signing out affects only that device.
- Nobody is emailed when they are invited. Whoever invited them copies a message and sends it.
- Nobody is emailed about checking either: the admin finds new pharmacies at the top of `/admin`, and the owner sees the result on their pharmacy's page.
- `admin_check` takes the `sent_at` the admin was shown. It moves when the owner changes something, so an approval never covers details the admin has not seen.
- Admins invite owners, and owners invite staff. Only an admin changes a plan or takes a page down. Admins can't read customers' questions or orders.

Setting up a Supabase project (once):

1. Authentication > Emails > SMTP Settings: connect an email service. A free project can't put a code in its emails without one, and its built-in service sends only to the project's own team.
2. Authentication > Emails > Templates: put `supabase/templates/sign-in-code.html` in both "Confirm sign up" and "Magic link or OTP", with the subject "Your sign-in code". New people get the first, returning people the second.
3. Authentication > Sign In / Providers > Email: keep "Confirm email" on.
4. Sign in to the app once. Then, in the SQL editor, make yourself the first platform admin:

```sql
insert into public.platform_admins (user_id) select id from auth.users where email = 'you@example.com';
```

## Not ready for real use

The dashboard under `/site/<address>/dashboard` works only on that browser's copy and has no sign-in, so it keeps nobody out. For a published pharmacy that address leads to its real dashboard. Don't enter real customer details there. The legal notes in `COMPLIANCE.md` need checking against the signed circular before launch.
