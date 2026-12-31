# Pharmacy pages for Uttar Pradesh

A public page for each retail pharmacy: drug licence, registered pharmacist, weekly stock list and a printed counter sign, with a dashboard to keep it up to date.

Started as a copy of `pharmacy-app-new` (commit `f6aa7f8`), which stays as it was. This copy serves many pharmacies instead of one.

## Run it

```
npm install
npm run dev -- -p 3108
```

For sign-in, first copy `.env.example` to `.env.local` and fill in both values. Everything else works without them.

| Address | What it is |
| --- | --- |
| `/` | Home, and the pharmacies set up in this browser |
| `/start` | Try setting up a pharmacy, kept in this browser only |
| `/signin` | Owners and staff sign in with an emailed code |
| `/pharmacies` | The signed-in person's pharmacies, and joining one that invited them |
| `/pharmacies/<address>` | What is still missing, publishing, its plan and people. Owners invite and remove staff, and mark the pharmacist |
| `/pharmacies/<address>/stock` | Its stock list: add, edit, import a CSV file, and confirm it against the shelf. Owners and staff |
| `/pharmacies/<address>/store` | Its store and licence details. Owners edit, staff read |
| `/pharmacies/<address>/pharmacist` | Its registered pharmacist, with the photo |
| `/admin` | For platform admins: every pharmacy, who owns it, its plan, and which renewals are due |
| `/admin/new` | Create a pharmacy and invite its owner |
| `/admin/<address>` | Change its plan, invite or remove people, check its licence details, take its page down, see its history |
| `/site/<address>` | A published pharmacy's public page, with `/medicines` and `/policies`. `/inquiry` and `/order` open only on the sample and on pharmacies kept in the browser |
| `/site/<address>/dashboard` | The browser-only dashboard, until every part of it is in the database |
| `/site/kashi-medicos` | The sample. Everything in it is made up, and the page says so |

In development, add `?data=worst`, `empty`, `one` or `huge` to try difficult data.

## Rules the code keeps

- An empty string means the owner has not given that detail. Pages show "Not provided". Nothing is filled in for them.
- A page is a draft until `missingDetails` in `src/lib/disclosures.ts` returns nothing. A draft's counter sign can't be printed.
- Only a named person confirming the list moves the public stock date. Editing or importing does not.
- A stock file is never guessed at. Rows without a schedule, category, stock status or MRP are left out, with the reason.
- Questions open only when a complaints contact is named. Delivery also needs a pharmacist, district, prescription email and return policy.
- Only an approval signed by the registered pharmacist lets a delivery order through.

## Database

The tables and access rules are in `supabase/migrations`, in the order they must run. Sign-in, people, store and pharmacist details, stock, publishing and the public page use them. Questions and orders do not yet.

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
- Pharmacist photos are public files under `<pharmacy id>/`. Replacing one uploads a new file, then removes the old one.

## Sign-in

Someone enters their email, gets a code, and joins every pharmacy that invited that address. An account without an invitation opens nothing. The database decides who can do what; hiding a button is only for convenience.

- `src/middleware.ts` renews the session on `/signin`, `/pharmacies` and `/admin` only. Each page under `/pharmacies` must call `openPharmacy` from `src/lib/pharmacy.ts` itself and show nothing without a membership, and each page under `/admin` must call `requireAdmin` from `src/lib/admin.ts`. A layout is not a guard.
- Signing out affects only that device.
- Nobody is emailed when they are invited. Whoever invited them copies a message and sends it.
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

Questions and orders are kept in one browser, not in the database, so a published pharmacy's page doesn't offer them yet. It doesn't offer the counter sign either, until its web address is final. The dashboard under `/site/<address>/dashboard` works only on that browser's copy and has no sign-in, so it keeps nobody out. For a published pharmacy that address leads to its real dashboard. Don't enter real customer details. The legal notes in `COMPLIANCE.md` need checking against the signed circular before launch.
