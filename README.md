# Pharmacy pages for Uttar Pradesh

A public page for each retail pharmacy: drug licence, registered pharmacist, weekly stock list and a printed counter sign, with a dashboard to keep it up to date.

Started as a copy of `pharmacy-app-new` (commit `f6aa7f8`), which stays as it was. This copy serves many pharmacies instead of one.

## Run it

```
npm install
npm run dev -- -p 3108
```

| Address | What it is |
| --- | --- |
| `/` | Home, and the pharmacies set up in this browser |
| `/start` | Set up a pharmacy |
| `/site/<address>` | A pharmacy's public page, with `/medicines`, `/inquiry`, `/order` and `/policies` |
| `/site/<address>/dashboard` | Its dashboard |
| `/site/kashi-medicos` | The sample. Everything in it is made up, and the page says so |

In development, add `?data=worst`, `empty`, `one` or `huge` to try difficult data.

## Rules the code keeps

- An empty string means the owner has not given that detail. Pages show "Not provided". Nothing is filled in for them.
- A page is a draft until `missingDetails` in `src/lib/disclosures.ts` returns nothing. A draft's counter sign can't be printed.
- Only a named person confirming the list moves the public stock date. Editing or importing does not.
- A stock file is never guessed at. Rows without a schedule, category, stock status or MRP are left out, with the reason.
- Questions open only when a complaints contact is named. Delivery also needs a pharmacist, district, prescription email and return policy.
- Only an approval signed by the registered pharmacist lets a delivery order through.

## Not ready for real use

Everything is kept in one browser. There is no server, database, sign-in or password yet, so the dashboard keeps nobody out. Don't enter real customer details. The legal notes in `COMPLIANCE.md` need checking against the signed circular before launch.
