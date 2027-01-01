import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { PHARMACIST_COLUMNS, STORE_COLUMNS, fromRow } from '../../src/lib/details.ts';
import { leftOutCsv, readStock, stockCsv } from '../../src/lib/csv.ts';
import { decodeFile, guessColumns, isOurs, matchedBefore, readTable } from '../../src/lib/stock-file.ts';
import { validateMedicineItem } from '../../src/lib/compliance.ts';
import { brandWithStrength, fillFrom, h1Salt, readMedicineList, readSalts, shortForm } from '../../src/lib/medicine-list.ts';
import { TERMS, TERMS_VERSION, registerCsv } from '../../src/lib/medicine-terms.ts';
import { RESERVED_SLUGS } from '../../src/lib/slug.ts';
import { PRICE_COLUMNS, STARTING_PRICES, priceChanges, priceProblems, toPriceRow, toPrices } from '../../src/lib/plans.ts';
import { missingDetails } from '../../src/lib/disclosures.ts';
import { MEDICINE_COLUMNS, PUBLIC_MEDICINE_COLUMNS, brokenRule, changedColumns, packStock, toMedicine, unpackStock } from '../../src/lib/medicines.ts';
import { openDatabase } from './local-db.mjs';

const U = Object.fromEntries(
  ['admin', 'ownerA', 'staffA', 'pharmA', 'ownerB', 'stranger'].map((n, i) => [n, `00000000-0000-4000-8000-00000000000${i + 1}`])
);
let db, A, B;
const med = {};

const rows = async (...a) => (await db.as(...a)).rows;
const count = async (who, table) => (await rows(who, `select count(*)::int n from public.${table}`))[0].n;
const refused = (promise, pattern) => assert.rejects(promise, (e) => (assert.match(e.message, pattern), true));
const DENIED = /permission denied|row-level security/;

const ADD = `insert into public.medicines (pharmacy_id, sku_code, brand_name, generic_name, category, schedule_class, stock_status, mrp, selling_price, return_shipping_cost)
  values ($1, $2, $3, $4, $5, $6, 'in_stock', $7, $8, 0) returning id`;
const inquiry = (slug, over = {}) => {
  const v = { topic: 'availability', self: 'self', name: 'Test Customer', phone: '9999999999', email: '', query: 'Test 10 mg', by: 'phone', notes: '', lang: 'en', consent: true, ...over };
  return db.as(null, 'select public.submit_inquiry($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) r',
    [slug, v.topic, v.self, v.name, v.phone, v.email, v.query, v.by, v.notes, v.lang, v.consent]).then((r) => r.rows[0].r);
};
const today = async (minus = 0) => (await db.system(`select (private.today() - $1::int)::text d`, [minus])).rows[0].d;
const order = async (slug, items, total, over = {}) => {
  const v = { district: 'Varanasi', phone: '9999999999', type: 'acute', date: await today(1), doctor: 'Test Doctor', reg: 'REG-1', consent: true, nosub: true, ...over };
  return db.as(null, 'select public.submit_order($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17) r',
    [slug, JSON.stringify(items), total, 'self', 'Test Customer', '1 Test Road, Varanasi', v.phone, 'c@example.com', v.district, v.type, v.date, v.doctor, v.reg, 'rx.jpg', v.nosub, 'en', v.consent])
    .then((r) => r.rows[0].r);
};
/** Reads a file as the upload screen does when nobody changes the matching. */
const readCsv = (text, saved = []) => {
  const table = readTable(text);
  return 'error' in table ? { ...table, items: [], leftOut: [] } : readStock(table, guessColumns(table), saved);
};
const sentAt = async (id) => (await db.system('select sent_at::text t from public.pharmacies where id = $1', [id])).rows[0].t;
const check = async (id, approved = true, reason = '', at) =>
  db.as(U.admin, 'select public.admin_check($1, $2, $3, $4)', [id, at ?? (await sentAt(id)), approved, reason]);
/** The owner sends it, an admin approves it, and the page is live. */
const goLive = async (owner, id) => {
  await db.as(owner, 'select public.send_for_check($1)', [id]);
  await check(id);
};
const setPaid = (id, days, tier = 'pro') => db.system(`update public.plans set tier = $2, paid_until = private.today() + $3::int where pharmacy_id = $1`, [id, tier, days]);
const complete = async (owner, id) => {
  await db.as(owner, `update public.store_profiles set licence_title='Pharmacy', entity_type='proprietorship', form_20_number='F20', licence_holder_name='H', premises_address='1 Road', revenue_district='Varanasi',
    grievance_officer_name='G', grievance_officer_phone='1', grievance_officer_email='g@example.com', registered_rx_email='rx@example.com', return_policy='Ask us' where pharmacy_id=$1`, [id]);
  await db.as(owner, `update public.pharmacists set full_name='Test Pharmacist', registration_number='R1', photo_path='x' where pharmacy_id=$1`, [id]);
};

before(async () => {
  db = await openDatabase();
  for (const [name, id] of Object.entries(U)) await db.system('insert into auth.users values ($1, $2, now())', [id, `${name.toLowerCase()}@example.com`]);
  await db.system('insert into public.platform_admins (user_id) values ($1)', [U.admin]);
  const create = async (slug, owner) =>
    (await rows(U.admin, `select public.admin_create_pharmacy($1, $2, $3, 'pro', private.today() + 30) id`, [slug, slug.toUpperCase(), owner]))[0].id;
  A = await create('store-a', 'OwnerA@example.com');
  B = await create('store-b', 'ownerb@example.com');
  await db.as(U.ownerA, `select public.accept_invitations('Owner A')`);
  await db.as(U.ownerB, `select public.accept_invitations('Owner B')`);
  for (const e of ['staffa', 'pharma']) await db.as(U.ownerA, `insert into public.invitations (pharmacy_id, email, role) values ($1, $2, 'staff')`, [A, `${e}@example.com`]);
  await db.as(U.staffA, `select public.accept_invitations('Staff A')`);
  await db.as(U.pharmA, `select public.accept_invitations('Pharmacist A')`);
  await db.as(U.ownerA, 'update public.members set is_pharmacist = true where user_id = $1', [U.pharmA]);
  const add = async (key, who, ...v) => (med[key] = (await rows(who, ADD, v))[0].id);
  await add('otc', U.staffA, A, 'A1', 'Balm', 'Menthol', 'OTC', 'OTC', 50, 50);
  await add('rx', U.staffA, A, 'A2', 'Telma', 'Telmisartan', 'Prescription', 'H', 100, 100);
  await add('h1', U.staffA, A, 'A3', 'Strong', 'Tramadol', 'Prescription', 'H1', 100, 100);
  await add('b', U.ownerB, B, 'A1', 'B Balm', 'Menthol', 'OTC', 'OTC', 60, 60);
});
after(() => db?.close());

test('a draft is invisible, and cannot go live while details are missing', async () => {
  for (const t of ['pharmacies', 'medicines']) assert.equal((await rows(null, `select count(id)::int n from public.${t}`))[0].n, 0);
  for (const t of ['store_profiles', 'pharmacists', 'plans']) assert.equal((await rows(null, `select count(pharmacy_id)::int n from public.${t}`))[0].n, 0);
  await refused(db.as(U.ownerA, 'select public.publish_pharmacy($1)', [A]), /Still missing: title on the licence.*pharmacist’s photo, someone to confirm the stock list/);
  await complete(U.ownerA, A);
  await complete(U.ownerB, B);
  await refused(db.as(U.ownerA, 'select public.publish_pharmacy($1)', [A]), /Still missing: someone to confirm the stock list\./);
  await refused(db.as(U.staffA, 'select public.confirm_stock($1, $2)', [A, ' ']), /Enter who checked/);
  await db.as(U.staffA, 'select public.confirm_stock($1, $2)', [A, 'Ravi']);
  await refused(db.as(U.staffA, 'select public.publish_pharmacy($1)', [A]), /Only the owner/);
  await refused(db.as(U.ownerB, 'select public.publish_pharmacy($1)', [A]), /don’t have access/);
  await refused(db.as(U.ownerA, 'select public.publish_pharmacy($1)', [A]), /has to be checked/);
  await goLive(U.ownerA, A);
  await db.as(U.ownerB, 'select public.confirm_stock($1, $2)', [B, 'Mina']);
  await goLive(U.ownerB, B);
  assert.equal((await rows(null, 'select slug from public.pharmacies')).length, 2);
});

test('a live page cannot lose a detail the law requires', async () => {
  await refused(db.as(U.ownerA, `update public.store_profiles set form_20_number = ' ' where pharmacy_id = $1`, [A]), /page is live.*Form 20 number/);
  await refused(db.as(U.ownerA, `update public.pharmacists set full_name = '' where pharmacy_id = $1`, [A]), /page is live.*pharmacist’s name/);
  await refused(db.as(U.ownerA, `update public.store_profiles set entity_type = 'pvt_ltd' where pharmacy_id = $1`, [A]), /CIN/);
});

test('visitors never see private columns or tables', async () => {
  for (const c of ['quantity_available', 'ptr', 'ptc', 'is_banned_fdc']) await refused(db.as(null, `select ${c} from public.medicines`), DENIED);
  await refused(db.as(null, 'select stock_confirmed_by from public.store_profiles'), DENIED);
  await refused(db.as(null, 'select paid_until from public.plans'), DENIED);
  for (const t of ['members', 'invitations', 'platform_admins', 'inquiries', 'rx_orders', 'activity_log']) await refused(db.as(null, `select * from public.${t}`), DENIED);
});

test('the public page asks only for what visitors may read, and shows a medicine as it was saved', async () => {
  await rows(null, `select ${Object.values(STORE_COLUMNS)}, stock_last_updated_at, dark_pattern_audit_state, dark_pattern_audit_completed_at from public.store_profiles`);
  await rows(null, `select ${Object.values(PHARMACIST_COLUMNS)}, photo_path from public.pharmacists`);
  const [row] = await rows(null, `select ${PUBLIC_MEDICINE_COLUMNS} from public.medicines where id = $1`, [med.rx]);
  const [saved] = (await db.system('select * from public.medicines where id = $1', [med.rx])).rows;
  const [shown] = unpackStock(packStock([row]));
  const { updatedAt, isBannedFdc, ...expected } = toMedicine(saved);
  assert.deepEqual({ ...shown, updatedAt, isBannedFdc }, { ...expected, updatedAt, isBannedFdc });
  assert.ok(!shown.isBannedFdc);
});

test('visitors cannot write to any table', async () => {
  for (const t of ['pharmacies', 'plans', 'members', 'invitations', 'platform_admins', 'store_profiles', 'pharmacists', 'medicines', 'inquiries', 'rx_orders', 'activity_log']) {
    await refused(db.as(null, `insert into public.${t} default values`), DENIED);
    await refused(db.as(null, `delete from public.${t}`), DENIED);
    await refused(db.as(null, `truncate public.${t} cascade`), DENIED);
  }
  await refused(db.as(null, `update public.medicines set mrp = 1`), DENIED);
});

test('expired and banned stock is hidden from visitors only', async () => {
  const [{ id }] = await rows(U.staffA, ADD, [A, 'OLD', 'Old', 'Old', 'OTC', 'OTC', 10, 10]);
  const seen = async () => (await rows(null, 'select id from public.medicines where id = $1', [id])).length;
  assert.equal(await seen(), 1);
  await db.as(U.staffA, 'update public.medicines set best_before_date = $2 where id = $1', [id, await today()]);
  assert.equal(await seen(), 1, 'still sellable on its last day');
  await db.as(U.staffA, 'update public.medicines set best_before_date = $2 where id = $1', [id, await today(1)]);
  assert.equal(await seen(), 0);
  await db.as(U.staffA, 'update public.medicines set best_before_date = null, is_banned_fdc = true where id = $1', [id]);
  assert.equal(await seen(), 0);
  assert.equal((await rows(U.staffA, 'select id from public.medicines where id = $1', [id])).length, 1);
  await db.as(U.staffA, 'delete from public.medicines where id = $1', [id]);
});

test('one pharmacy cannot see or change another', async () => {
  for (const who of [U.ownerB, U.stranger]) {
    for (const t of ['store_profiles', 'pharmacists', 'medicines', 'plans', 'members', 'activity_log'])
      assert.equal((await rows(who, `select 1 from public.${t} where pharmacy_id = $1`, [A])).length, 0, `${t} leaked`);
    assert.equal((await rows(who, 'select 1 from public.pharmacies where id = $1', [A])).length, 0);
    assert.equal((await db.as(who, 'update public.medicines set mrp = 999 where id = $1', [med.otc])).affectedRows, 0);
    assert.equal((await db.as(who, 'delete from public.medicines where id = $1', [med.otc])).affectedRows, 0);
    assert.equal((await db.as(who, `update public.store_profiles set phone = 'x' where pharmacy_id = $1`, [A])).affectedRows, 0);
    assert.equal((await db.as(who, `update public.pharmacists set full_name = 'x' where pharmacy_id = $1`, [A])).affectedRows, 0);
    assert.equal((await db.as(who, 'delete from public.members where pharmacy_id = $1', [A])).affectedRows, 0);
    await refused(db.as(who, ADD, [A, 'HACK', 'x', 'x', 'OTC', 'OTC', 1, 1]), DENIED);
    await refused(db.as(who, `insert into public.invitations (pharmacy_id, email, role) values ($1, 'evil@example.com', 'staff')`, [A]), DENIED);
    for (const f of [`confirm_stock($1, 'Evil')`, 'unpublish_pharmacy($1)', `sign_yearly_audit($1, '{}')`]) await refused(db.as(who, `select public.${f}`, [A]), /don’t have access/);
  }
  await refused(db.as(U.ownerB, 'update public.medicines set pharmacy_id = $1', [A]), DENIED);
});

test('staff cannot act as the owner, and nobody can promote themselves', async () => {
  assert.equal((await db.as(U.staffA, `update public.store_profiles set phone = 'x' where pharmacy_id = $1`, [A])).affectedRows, 0);
  assert.equal((await db.as(U.staffA, 'update public.members set is_pharmacist = true where user_id = $1', [U.staffA])).affectedRows, 0);
  await refused(db.as(U.staffA, `insert into public.invitations (pharmacy_id, email, role) values ($1, 'z@example.com', 'staff')`, [A]), DENIED);
  await refused(db.as(U.ownerA, `insert into public.invitations (pharmacy_id, email, role) values ($1, 'z@example.com', 'owner')`, [A]), DENIED);
  await refused(db.as(U.ownerA, `update public.members set role = 'owner'`), DENIED);
  await refused(db.as(U.stranger, `insert into public.members (pharmacy_id, user_id, role, display_name) values ($1, $2, 'owner', 'Evil')`, [A, U.stranger]), DENIED);
  await refused(db.as(U.ownerA, 'insert into public.platform_admins (user_id) values ($1)', [U.ownerA]), DENIED);
  await refused(db.as(U.ownerA, `select public.admin_create_pharmacy('my-own', 'X', 'a@example.com', 'pro', '2099-01-01')`), /platform admin/);
  assert.equal((await db.as(U.ownerA, 'delete from public.members where user_id = $1', [U.ownerA])).affectedRows, 0, 'an owner cannot lock everyone out');
});

test('only an admin can change a plan', async () => {
  assert.equal((await db.as(U.ownerA, `update public.plans set paid_until = '2099-01-01', tier = 'pro'`)).affectedRows, 0);
  assert.equal((await db.as(U.admin, `update public.plans set tier = 'pro' where pharmacy_id = $1`, [A])).affectedRows, 1);
});

test('dates and names that must be earned cannot be typed in', async () => {
  for (const set of ['stock_last_updated_at = now()', `stock_confirmed_by = 'x'`, 'dark_pattern_audit_completed_at = now()'])
    await refused(db.as(U.ownerA, `update public.store_profiles set ${set}`), DENIED);
  await refused(db.as(U.ownerA, 'update public.pharmacies set published_at = now()'), DENIED);
  await refused(db.as(U.ownerA, `update public.pharmacies set slug = 'other'`), DENIED);
  await refused(db.as(U.ownerA, `select public.sign_yearly_audit($1, '{"dp-01": true}')`, [A]), /all 13/);
  const date = async () => (await db.system('select stock_last_updated_at::text d from public.store_profiles where pharmacy_id = $1', [A])).rows[0].d;
  const earlier = await date();
  await db.as(U.staffA, `update public.medicines set description = 'edited' where id = $1`, [med.otc]);
  assert.equal(await date(), earlier, 'editing stock must not move the public date');
});

test('invitations need the emailed code, the right inbox and an open invitation', async () => {
  const join = (who, method) => db.as(who, `select public.accept_invitations('Name') n`, [], method).then((r) => r.rows[0].n);
  await db.as(U.ownerA, `insert into public.invitations (pharmacy_id, email, role) values ($1, 'stranger@example.com', 'staff')`, [A]);
  await refused(join(U.stranger, 'password'), /code we email/);
  await db.system('update auth.users set email_confirmed_at = null where id = $1', [U.stranger]);
  await refused(join(U.stranger), /code we email/);
  await db.system('update auth.users set email_confirmed_at = now() where id = $1', [U.stranger]);
  await db.system(`update public.invitations set expires_at = now() - interval '1 minute' where email = 'stranger@example.com'`);
  assert.equal(await join(U.stranger), 0, 'expired');
  await db.system(`update public.invitations set expires_at = now() + interval '1 day' where email = 'stranger@example.com'`);
  assert.equal(await join(U.ownerB), 0, 'not theirs');
  assert.equal(await join(U.stranger), 1);
  assert.equal(await join(U.stranger), 0, 'once only');
  assert.equal((await db.as(U.ownerA, 'delete from public.members where user_id = $1', [U.stranger])).affectedRows, 1);
  assert.equal((await rows(U.stranger, 'select 1 from public.medicines')).length, 0, 'access ends at once');
  await refused(db.as(null, `select public.accept_invitations('Name')`), DENIED);
});

test('stock rules hold whatever is sent', async () => {
  await refused(db.as(U.staffA, ADD, [A, ' a1 ', 'Copy', 'x', 'OTC', 'OTC', 5, 5]), /medicines_one_per_code/);
  await refused(db.as(U.staffA, ADD, [A, 'P', 'Pregeb', 'Pregabalin 75', 'Prescription', 'H', 5, 5]), /pregabalin_is/);
  await refused(db.as(U.staffA, ADD, [A, 'P', 'Over', 'x', 'OTC', 'OTC', 5, 6]), /price_within_mrp/);
  await refused(db.as(U.staffA, ADD, [A, 'P', 'Cheap', 'x', 'OTC', 'OTC', 5, 4]), /discount_needs_30_day_low/);
  await refused(db.as(U.staffA, ADD, [A, 'P', 'NoSchedule', 'x', 'OTC', null, 5, 5]), /not-null|null value/);
});

test('questions: consent, validity, privacy and withdrawal', async () => {
  await refused(inquiry('store-a', { consent: false }), /consent/);
  await refused(inquiry('store-a', { consent: null }), /consent/);
  await refused(inquiry('store-a', { phone: '123' }), /phone/);
  await refused(inquiry('store-a', { by: 'email' }), /email_reply/);
  await refused(inquiry('nobody'), /doesn’t take questions/);
  const { reference_code: ref } = await inquiry('STORE-A');
  assert.match(ref, /^INQ-\d{4}-[2-9A-Z]{8}$/);
  assert.equal(await count(U.staffA, 'inquiries'), 1);
  for (const who of [U.ownerB, U.admin, U.stranger]) assert.equal(await count(who, 'inquiries'), 0, 'private to the pharmacy');
  await refused(db.as(U.staffA, `update public.inquiries set phone = '1111111111'`), DENIED);
  await refused(db.as(U.ownerA, 'delete from public.inquiries'), DENIED);
  assert.equal((await db.as(U.staffA, `update public.inquiries set status = 'contacted'`)).affectedRows, 1);
  const withdraw = async (slug, r) => (await rows(null, 'select public.withdraw_inquiry($1, $2) ok', [slug, r]))[0].ok;
  assert.equal(await withdraw('store-b', ref), false);
  assert.equal(await withdraw('store-a', ` ${ref.toLowerCase()} `), true);
  assert.equal((await db.as(U.staffA, `update public.inquiries set status = 'new'`)).affectedRows, 0, 'withdrawn is final');
  const [gone] = (await db.system('select * from public.inquiries where reference_code = $1', [ref])).rows;
  assert.ok(!/Test Customer|9999999999/.test(JSON.stringify(gone)) && gone.medicine_query === 'Removed', 'their details are removed');
  assert.ok(gone.consent_timestamp, 'the record of consent stays');
  const log = JSON.stringify((await db.system('select * from public.activity_log')).rows);
  assert.ok(!log.includes('Test Customer') && !log.includes('9999999999'), 'no customer details in the activity log');
});

test('orders: the database sets the price and refuses what the law does not allow', async () => {
  const line = (id, quantity = 1) => ({ medicine_id: id, quantity });
  await refused(order('store-a', [line(med.otc)], 1), /price changed/);
  await refused(order('store-a', [line(med.h1)], 100), /can’t be ordered online/);
  await refused(order('store-a', [line(med.b)], 60), /no longer listed/);
  await refused(order('store-a', [line(med.otc, 11)], 550), /isn’t available/);
  await refused(order('store-a', [line(med.otc, 6), line(med.otc, 6)], 600), /isn’t available/);
  await refused(order('store-a', [line(med.otc, -1)], -50), /isn’t available/);
  await refused(order('store-a', [line(med.otc, 2), line(med.otc, -1)], 50), /isn’t available/);
  await refused(order('store-a', [], 0), /between 1 and 30/);
  await refused(order('store-a', [line(med.otc)], 50, { district: 'Lucknow' }), /only within Varanasi/);
  await refused(order('store-a', [line(med.otc)], 50, { consent: false }), /consent/);
  await refused(order('store-a', [line(med.rx)], 100, { date: await today(8) }), /too old/);
  await refused(order('store-a', [line(med.rx)], 100, { date: await today(-1) }), /in the future/);
  await refused(order('store-a', [line(med.rx)], 100, { doctor: '' }), /prescription_details/);
  await refused(order('store-a', [line(med.rx)], 100, { nosub: false }), /prescription_details/);
  const o = await order('store-a', [line(med.rx, 2), line(med.otc)], 250);
  assert.equal(Number(o.total_payable), 250);
  assert.match(o.rx_upload_path, new RegExp(`^${A}/`));
  const saved = (await db.system('select items from public.rx_orders')).rows[0].items;
  assert.ok(saved.every((i) => 'gst_rate' in i && 'hsn_code' in i), 'tax details stay with the order');
  assert.equal(await count(U.staffA, 'rx_orders'), 1);
  for (const who of [U.ownerB, U.admin, U.stranger]) assert.equal(await count(who, 'rx_orders'), 0);
  await refused(db.as(U.ownerA, `update public.rx_orders set verification_status = 'approved'`), DENIED);
  await refused(db.as(U.ownerA, 'delete from public.rx_orders'), DENIED);
});

test('customers can’t flood a pharmacy', async () => {
  const E = (await rows(U.admin, `select public.admin_create_pharmacy('store-e', 'E', 'e@example.com', 'pro', private.today() + 30) id`))[0].id;
  await db.system(`insert into public.members (pharmacy_id, user_id, role, display_name) values ($1, $2, 'owner', 'Eve')`, [E, U.ownerA]);
  await complete(U.ownerA, E);
  await db.as(U.ownerA, ADD, [E, 'E1', 'Balm', 'Menthol', 'OTC', 'OTC', 50, 50]);
  await db.as(U.ownerA, 'select public.confirm_stock($1, $2)', [E, 'Eve']);
  await goLive(U.ownerA, E);
  const from = (headers) => db.system(`select set_config('request.headers', $1, false)`, [JSON.stringify(headers)]);
  let n = 0;
  const ask = (over = {}) => inquiry('store-e', { phone: String(7000000000 + n++), ...over });

  await from({});
  for (let i = 0; i < 5; i++) await ask({ phone: '98888 88888' });
  await refused(ask({ phone: '+91 9888888888' }), /several messages from this phone number/);
  const balm = (await db.system('select id from public.medicines where pharmacy_id = $1', [E])).rows[0].id;
  await refused(order('store-e', [{ medicine_id: balm, quantity: 1 }], 50, { phone: '9888888888' }), /several messages/);
  await inquiry('store-a', { phone: '9888888888' });

  await from({ 'x-forwarded-for': '203.0.113.7, 10.0.0.1' });
  for (let i = 0; i < 20; i++) await ask();
  await refused(ask(), /from your connection/);
  await from({ 'x-forwarded-for': '198.51.100.1', 'cf-connecting-ip': '203.0.113.7' });
  await refused(ask(), /from your connection/);
  await db.system(`update private.form_senders set sent_at = now() - interval '61 minutes'`);
  await ask();
  assert.equal((await db.system('select count(*)::int n from private.form_senders')).rows[0].n, 1, 'old addresses are gone');
  await from({ 'x-forwarded-for': '2001:db8:1:2:aaaa::1' });
  await ask();
  assert.equal((await db.system(`select count(*)::int n from private.form_senders where address = '2001:db8:1:2::/64'`)).rows[0].n, 1);
  for (const bad of ['', 'not an address']) {
    await from({ 'x-forwarded-for': bad });
    await ask();
  }

  await from({});
  while ((await db.system('select count(*)::int n from public.inquiries where pharmacy_id = $1', [E])).rows[0].n < 60) await ask();
  await refused(ask(), /too many messages right now/);
  await inquiry('store-a', { phone: '9777777777' });
  for (const who of [null, U.ownerA]) await refused(db.as(who, 'select * from private.form_senders'), DENIED);

  // The nightly clean-up keeps the promise in the privacy notice.
  await db.system(`update public.inquiries set created_at = now() - interval '1 year 1 hour' where pharmacy_id = $1 and phone like '70000000%'`, [E]);
  await db.system(`update public.inquiries set created_at = now() - interval '364 days' where pharmacy_id = $1 and phone not like '70000000%'`, [E]);
  await db.system('select private.delete_old_details()');
  assert.equal((await db.system('select count(*)::int n from public.inquiries where pharmacy_id = $1', [E])).rows[0].n, 5, 'only those over a year old go');
  for (const who of [null, U.ownerA, U.admin]) await refused(db.as(who, 'select private.delete_old_details()'), DENIED);

  const open = async (slug) => (await rows(null, 'select public.open_forms($1) o', [slug]))[0].o;
  assert.deepEqual(await open('STORE-E'), { questions: true, delivery: true, own_address: false });
  await setPaid(E, -1);
  assert.deepEqual(await open('store-e'), { questions: false, delivery: false, own_address: false }, 'an ended plan closes them while the page is up');
  await setPaid(E, 30, 'growth');
  assert.deepEqual(await open('store-e'), { questions: true, delivery: false, own_address: false });
  assert.deepEqual(await open('nobody'), { questions: false, delivery: false, own_address: false });
});

test('approval needs the pharmacist, the prescription and every check', async () => {
  const [{ id, rx_upload_path: path }] = (await db.system('select id, rx_upload_path from public.rx_orders')).rows;
  const all = Object.fromEntries(['patientIdentityVerified', 'notExcludedSchedule', 'prescriberIdentityVerified', 'rxDateWithinLimit', 'dosageAndQtyLegible', 'noSubstitutionLocked'].map((k) => [k, true]));
  const review = (who, decision, checks = all, reason = '') => db.as(who, 'select public.review_order($1, $2, $3, $4)', [id, decision, JSON.stringify(checks), reason]);
  const put = (who, bucket, name) => db.as(who, 'insert into storage.objects (bucket_id, name) values ($1, $2)', [bucket, name]);

  await refused(review(U.ownerB, 'approved'), /don’t have access/);
  await refused(review(U.ownerA, 'approved'), /Only the registered pharmacist/);
  await refused(review(U.pharmA, 'approved'), /No prescription was uploaded/);

  await refused(put(null, 'prescriptions', `${A}/guess/file`), DENIED);
  await refused(put(null, 'pharmacist-photos', `${A}/x.jpg`), DENIED);
  await put(null, 'prescriptions', path);
  assert.equal((await rows(null, 'select 1 from storage.objects')).length, 0, 'visitors cannot read prescriptions');
  for (const who of [U.ownerB, U.admin, U.stranger]) assert.equal((await rows(who, 'select 1 from storage.objects')).length, 0);
  assert.equal((await rows(U.staffA, 'select 1 from storage.objects')).length, 1);
  assert.equal((await db.as(U.ownerA, 'delete from storage.objects')).affectedRows, 0, 'prescriptions are kept');
  await refused(put(U.ownerB, 'pharmacist-photos', `${A}/x.jpg`), DENIED);
  await refused(put(U.staffA, 'pharmacist-photos', `${A}/x.jpg`), DENIED);
  await put(U.ownerA, 'pharmacist-photos', `${A}/x.jpg`);

  await refused(review(U.pharmA, 'approved', { ...all, rxDateWithinLimit: false }), /Finish every check/);
  await refused(review(U.pharmA, 'approved', null), /Finish every check/);
  await refused(review(U.pharmA, 'rejected', {}, ' '), /Say why/);
  await db.system(`update public.pharmacists set registration_valid_upto = private.today() - 1 where pharmacy_id = $1`, [A]);
  await refused(review(U.pharmA, 'approved'), /registration has expired/);
  await db.system(`update public.pharmacists set registration_valid_upto = null where pharmacy_id = $1`, [A]);
  await db.system(`update public.medicines set schedule_class = 'H1' where id = $1`, [med.rx]);
  await refused(review(U.pharmA, 'approved'), /only at the counter/);
  await db.system(`update public.medicines set schedule_class = 'H' where id = $1`, [med.rx]);
  await review(U.pharmA, 'approved');
  const [o] = await rows(U.staffA, 'select verification_status, verified_by, verified_by_user from public.rx_orders');
  assert.deepEqual(o, { verification_status: 'approved', verified_by: 'Test Pharmacist (R1)', verified_by_user: U.pharmA });
  await refused(review(U.pharmA, 'rejected', {}, 'Changed my mind'), /already approved/);
});

test('trade prices show only when the owner turns them on', async () => {
  await db.as(U.ownerA, 'update public.medicines set ptr = 30 where id = $1', [med.otc]);
  const prices = () => rows(null, `select * from public.hospital_prices('store-a')`);
  assert.equal((await prices()).length, 0);
  await db.as(U.ownerA, 'update public.store_profiles set hospital_ptr_ptc_mode = true where pharmacy_id = $1', [A]);
  const shown = (await prices()).find((p) => p.medicine_id === med.otc);
  assert.deepEqual([Number(shown.ptr), Number(shown.ptc)], [30, 50], 'PTC is the selling price');
  await refused(db.as(U.ownerA, 'update public.medicines set ptr = 50.01 where id = $1', [med.otc]), /ptr_within_mrp/);
  const over = validateMedicineItem({ brandName: 'X', genericName: 'x', description: '', warningNote: '', mrp: 50, sellingPrice: 50, ptr: 51, dpcoCeilingPrice: null });
  assert.ok(over.some((i) => i.severity === 'error' && i.message.startsWith('PTR')));
});

test('packages open only their own features', async () => {
  await setPaid(B, 30, 'starter');
  await refused(inquiry('store-b'), /doesn’t take questions/);
  await setPaid(B, 30, 'growth');
  await inquiry('store-b');
  await refused(order('store-b', [{ medicine_id: med.b, quantity: 1 }], 60), /doesn’t take delivery/);
  await setPaid(B, 30, 'pro');
  await order('store-b', [{ medicine_id: med.b, quantity: 1 }], 60);
});

test('a lapsed plan stops editing, keeps the page 30 days, and still lets staff answer', async () => {
  const live = async () => (await rows(null, `select 1 from public.pharmacies where slug = 'store-b'`)).length;
  const edit = async () => (await db.as(U.ownerB, `update public.medicines set description = 'x' where id = $1`, [med.b])).affectedRows;
  await setPaid(B, 0);
  assert.equal(await edit(), 1, 'the last paid day counts');
  await setPaid(B, -1);
  assert.equal(await edit(), 0);
  await refused(db.as(U.ownerB, ADD, [B, 'N', 'n', 'n', 'OTC', 'OTC', 1, 1]), DENIED);
  await refused(db.as(U.ownerB, `select public.confirm_stock($1, 'Mina')`, [B]), /plan has ended/);
  await refused(inquiry('store-b'), /doesn’t take questions/);
  assert.equal((await db.as(U.ownerB, `update public.inquiries set status = 'resolved'`)).affectedRows, 1);
  const [{ id }] = await rows(U.ownerB, `select id from public.rx_orders where verification_status = 'pending'`);
  await db.as(U.ownerB, `select public.review_order($1, 'rejected', null, 'We are closed')`, [id]);
  assert.equal(await live(), 1);
  await setPaid(B, -30);
  assert.equal(await live(), 1);
  await setPaid(B, -31);
  assert.equal(await live(), 0);
  await setPaid(B, 30);
});

test('starter is free and never runs out', async () => {
  const live = async () => (await rows(null, `select 1 from public.pharmacies where slug = 'store-b'`)).length;
  const edit = async () => (await db.as(U.ownerB, `update public.medicines set description = 'y' where id = $1`, [med.b])).affectedRows;
  await setPaid(B, -400);
  assert.deepEqual([await live(), await edit()], [0, 0]);
  // An admin moves a pharmacy that stopped paying to Starter, with or without its old date.
  for (const paid of [await today(400), null]) {
    await db.as(U.admin, `update public.plans set tier = 'starter', paid_until = $2 where pharmacy_id = $1`, [B, paid]);
    assert.deepEqual([await live(), await edit()], [1, 1]);
    await db.as(U.ownerB, `select public.confirm_stock($1, 'Mina')`, [B]);
    await refused(inquiry('store-b'), /doesn’t take questions/);
  }
  for (const tier of ['growth', 'pro']) await refused(db.as(U.admin, 'update public.plans set tier = $2 where pharmacy_id = $1', [B, tier]), /paid_plans_have_an_end/);
  await refused(rows(U.admin, `select public.admin_create_pharmacy('no-date', 'N', 'n@example.com', 'pro', null)`), /paid_plans_have_an_end/);
  await setPaid(B, 30);
  const said = (await db.system(`select summary from public.activity_log where pharmacy_id = $1 and action = 'PLAN_CHANGED' order by id desc limit 2`, [B])).rows.map((r) => r.summary);
  assert.match(said[0], /^Plan set to pro, paid until \d\d \w{3} \d{4}\.$/);
  assert.equal(said[1], 'Plan set to starter, which is free.');
});

test('an admin can take a page down, and the owner cannot undo it', async () => {
  const live = async () => (await rows(null, `select 1 from public.pharmacies where slug = 'store-b'`)).length;
  const suspend = (who, on, why = 'Licence not found') => db.as(who, 'select public.admin_set_suspended($1, $2, $3)', [B, on, why]);
  await refused(suspend(U.ownerA, true), /platform admin/);
  await refused(suspend(U.admin, true, ''), /Say why/);
  assert.equal(await live(), 1);
  await suspend(U.admin, true);
  assert.equal(await live(), 0);
  await refused(inquiry('store-b'), /doesn’t take questions/);
  await db.as(U.ownerB, 'select public.publish_pharmacy($1)', [B]);
  assert.equal(await live(), 0);
  await refused(suspend(U.ownerB, false), /platform admin/);
  await suspend(U.admin, false);
  assert.equal(await live(), 1);
});

test('only an admin gives a pharmacy its own address, and it works while a paid plan and the page last', async () => {
  const set = (who, on, id = A) => db.as(who, 'select public.admin_set_own_address($1, $2)', [id, on]);
  const opens = async () => (await rows(null, `select public.open_forms('store-a') o`))[0].o.own_address;
  const was = (await db.system('select tier, paid_until::text paid from public.plans where pharmacy_id = $1', [A])).rows[0];
  for (const who of [U.ownerA, U.staffA, U.stranger]) await refused(set(who, true), /platform admin/);
  await refused(set(null, true), DENIED);
  for (const who of [U.ownerA, U.admin]) await refused(db.as(who, 'update public.pharmacies set own_address = true'), DENIED);
  await refused(db.as(null, 'select own_address from public.pharmacies'), DENIED);

  await setPaid(A, 30, 'starter');
  await refused(set(U.admin, true), /Growth and Pro/);
  await setPaid(A, -1, 'growth');
  await refused(set(U.admin, true), /Growth and Pro/);
  await setPaid(A, 0, 'growth');
  assert.equal(await opens(), false);
  await set(U.admin, true);
  await set(U.admin, true);
  assert.equal(await opens(), true, 'the last paid day still counts');
  const logged = () => rows(U.ownerA, `select summary from public.activity_log where pharmacy_id = $1 and action = 'OWN_ADDRESS'`, [A]);
  assert.equal((await logged()).length, 1, 'switching it on twice is one entry, which the owner can read');

  await setPaid(A, -1, 'growth');
  assert.equal(await opens(), false, 'it stops with the plan, though the page stays up');
  await setPaid(A, 30, 'starter');
  assert.equal(await opens(), false);
  await setPaid(A, 30, 'pro');
  assert.equal(await opens(), true, 'and comes back with it');
  await db.as(U.admin, `select public.admin_set_suspended($1, true, 'Test')`, [A]);
  assert.equal(await opens(), false);
  await db.as(U.admin, `select public.admin_set_suspended($1, false, 'Test')`, [A]);
  await setPaid(A, -1, 'pro');
  await set(U.admin, false);
  assert.equal((await logged()).length, 2, 'it can be switched off after the plan has ended');
  await db.system('update public.plans set tier = $2, paid_until = $3 where pharmacy_id = $1', [A, was.tier, was.paid]);
  assert.equal(await opens(), false);
});

test('only an admin sets the plan prices, anyone can read them, and the history stays', async () => {
  const now = async (who = null) => toPrices((await rows(who, 'select * from public.plan_prices()'))[0]);
  assert.deepEqual(await now(), STARTING_PRICES, 'nothing changes on the home page by itself');
  const columns = Object.values(PRICE_COLUMNS);
  const set = (who, prices) => {
    const row = toPriceRow(prices);
    return db.as(who, `insert into public.price_lists (${columns}) values (${columns.map((_, i) => `$${i + 1}`)})`, columns.map((c) => row[c]));
  };
  const next = { ...STARTING_PRICES, growthMonth: 1099, growthYear: 10999, setupFee: 0 };
  for (const who of [null, U.ownerA, U.stranger]) await refused(set(who, next), DENIED);
  await set(U.admin, next);
  assert.deepEqual(await now(), next);
  assert.deepEqual(await now(U.ownerB), next);
  assert.deepEqual(priceChanges(STARTING_PRICES, next).map((c) => [c.label, c.from, c.to]), [
    ['Growth, a month', '₹999', '₹1,099'],
    ['Growth, a year', '₹9,999', '₹10,999'],
    ['Set-up fee', '₹1,499', '₹0'],
  ]);
  assert.equal(await count(U.admin, 'price_lists'), 2);
  assert.equal(await count(U.ownerA, 'price_lists'), 0);
  await refused(db.as(null, 'select set_by from public.price_lists'), DENIED);
  for (const sql of ['update public.price_lists set setup_fee = 1', 'delete from public.price_lists', `insert into public.price_lists (set_by) values ('x')`]) await refused(db.as(U.admin, sql), DENIED);

  // The form and the database refuse the same prices.
  const cases = [{}, { growthYear: 13188 }, { growthYear: 13189 }, { proMonth: 1098 }, { proMonth: 1099, proYear: 10999 }, { proYear: 10998 }, { growthMonth: 0 }, { extraStoreDiscount: 91 }, { extraStoreDiscount: 0 }, { setupFee: -1 }];
  for (const change of cases) {
    const tried = { ...next, ...change };
    const saved = await set(U.admin, tried).then(() => true, (e) => (assert.match(e.message, /violates check/), false));
    assert.equal(saved, Object.keys(priceProblems(tried)).length === 0, JSON.stringify(change));
  }
  for (const bad of [null, 9.5, NaN]) assert.ok(priceProblems({ ...next, setupFee: bad }).setupFee);
});

test('an agreed price is for admins only', async () => {
  const add = (who) => db.as(who, `insert into public.agreed_prices (pharmacy_id, amount, period, note) values ($1, 7999, 'year', 'For 2 years')`, [A]);
  for (const who of [null, U.ownerA]) await refused(add(who), DENIED);
  const before = await count(U.ownerA, 'activity_log');
  await add(U.admin);
  assert.equal(await count(U.admin, 'agreed_prices'), 1);
  assert.equal(await count(U.ownerA, 'agreed_prices'), 0);
  assert.equal((await db.as(U.ownerA, 'update public.agreed_prices set amount = 1')).affectedRows, 0);
  assert.equal(await count(U.ownerA, 'activity_log'), before, 'the owner gets no hint of it');
  await db.as(U.admin, 'delete from public.agreed_prices where pharmacy_id = $1', [A]);
});

test('anyone with an emailed code can start a free pharmacy, up to 3', async () => {
  const start = (who, slug, name = 'New Store', me = 'Nita', method) =>
    db.as(who, 'select public.start_pharmacy($1, $2, $3) id', [slug, name, me], method).then((r) => r.rows[0].id);
  await refused(start(null, 'mine'), DENIED);
  await refused(start(U.stranger, 'mine', 'X', 'Nita', 'password'), /code we email/);
  await refused(start(U.stranger, 'mine', 'X', ' '), /Enter your name/);
  await refused(start(U.stranger, 'mine', ' '), /store_name/);
  await refused(start(U.stranger, 'store-a'), /pharmacies_slug_key/);
  for (const slug of RESERVED_SLUGS) await refused(start(U.stranger, slug), /slug_reserved/);
  assert.equal((await rows(U.stranger, 'select 1 from public.pharmacies')).length, 0, 'a refusal leaves nothing half made');

  const id = await start(U.stranger, ' Mine-1 ');
  const [mine] = await rows(U.stranger, `select p.slug, p.published_at, p.checked_at, l.tier, l.paid_until, m.role, m.display_name from public.pharmacies p
    join public.plans l on l.pharmacy_id = p.id join public.members m on m.pharmacy_id = p.id where p.id = $1`, [id]);
  assert.deepEqual(mine, { slug: 'mine-1', published_at: null, checked_at: null, tier: 'starter', paid_until: null, role: 'owner', display_name: 'Nita' });
  assert.equal((await db.as(U.stranger, `update public.plans set tier = 'pro', paid_until = '2099-01-01'`)).affectedRows, 0);
  assert.equal((await db.as(U.stranger, `update public.store_profiles set phone = '1' where pharmacy_id = $1`, [id])).affectedRows, 1);
  assert.deepEqual([...new Set((await rows(U.stranger, 'select actor_name from public.activity_log')).map((r) => r.actor_name))], ['Nita']);
  await start(U.stranger, 'mine-2');
  await start(U.stranger, 'mine-3');
  await refused(start(U.stranger, 'mine-4'), /already started 3/);
  await db.system(`delete from public.pharmacies where slug like 'mine-%'`);
});

test('someone invited is told who by, and nobody else is', async () => {
  const invited = async (who) => (await rows(who, 'select * from public.my_invitations()')).map((r) => r.store_name);
  await refused(invited(null), DENIED);
  await db.as(U.admin, `insert into public.invitations (pharmacy_id, email, role) values ($1, 'stranger@example.com', 'owner')`, [B]);
  assert.deepEqual([await invited(U.stranger), await invited(U.staffA)], [['STORE-B'], []]);
  await db.system(`update public.invitations set expires_at = now() where email = 'stranger@example.com' and accepted_at is null`);
  assert.deepEqual(await invited(U.stranger), []);
  await db.system(`delete from public.invitations where email = 'stranger@example.com' and accepted_at is null`);
});

test('a page first goes live only after an admin checks it, and a changed licence is checked again', async () => {
  const id = (await rows(U.stranger, `select public.start_pharmacy('to-check', 'To Check', 'Nita') id`))[0].id;
  const live = async () => (await rows(null, `select 1 from public.pharmacies where slug = 'to-check'`)).length;
  const state = async () =>
    (await rows(U.stranger, 'select checked_at is not null checked, sent_at is not null sent, check_note note from public.pharmacies where id = $1', [id]))[0];
  const send = (who = U.stranger) => db.as(who, 'select public.send_for_check($1)', [id]);
  const edit = (set) => db.as(U.stranger, `update public.store_profiles set ${set} where pharmacy_id = $1`, [id]);

  await refused(send(), /Still missing/);
  await complete(U.stranger, id);
  assert.equal((await state()).sent, false, 'filling it in sends nothing');
  await db.as(U.stranger, ADD, [id, 'S1', 'Balm', 'Menthol', 'OTC', 'OTC', 50, 50]);
  await db.as(U.stranger, `select public.confirm_stock($1, 'Nita')`, [id]);
  await refused(send(U.ownerA), /don’t have access/);
  for (const set of ['checked_at = now()', 'sent_at = now()', `check_note = ''`, 'created_by = null'])
    await refused(db.as(U.stranger, `update public.pharmacies set ${set}`), DENIED);
  await send();
  await refused(db.as(U.stranger, 'select public.publish_pharmacy($1)', [id]), /has to be checked/);
  await refused(db.as(U.stranger, 'select public.admin_check($1, $2, true, null)', [id, await sentAt(id)]), /platform admin/);

  // The owner swaps the number while the admin is reading the old one.
  const seen = await sentAt(id);
  await edit(`form_20_number = 'OTHER'`);
  await refused(check(id, true, '', seen), /changed since you opened it/);
  await refused(check(id, false, ' '), /Say what to fix/);
  await check(id, false, 'The number is not on the register');
  assert.deepEqual([await state(), await live()], [{ checked: false, sent: false, note: 'The number is not on the register' }, 0]);

  await send();
  assert.equal((await state()).note, '');
  await edit(`form_20_number = ''`);
  await refused(check(id), /since removed: Form 20 number/);
  await edit(`form_20_number = 'F20'`);
  await check(id);
  assert.deepEqual([await state(), await live()], [{ checked: true, sent: false, note: '' }, 1]);

  // Afterwards the owner is free to take it down, put it back and change everyday details.
  await db.as(U.stranger, 'select public.unpublish_pharmacy($1)', [id]);
  await db.as(U.stranger, 'select public.publish_pharmacy($1)', [id]);
  await edit(`phone = '3'`);
  assert.deepEqual([(await state()).sent, await live()], [false, 1]);
  for (const set of [`form_20_number = 'NEW'`, `store_name = 'Other'`, `premises_address = '2 Road'`, `licence_holder_name = 'Z'`]) {
    await edit(set);
    assert.deepEqual([(await state()).sent, await live()], [true, 1], 'looked at again while the page stays up');
    await check(id);
  }
  // Approving a change does not put back a page the owner took down.
  await db.as(U.stranger, 'select public.unpublish_pharmacy($1)', [id]);
  await edit(`form_20_number = 'NEWER'`);
  await check(id);
  assert.equal(await live(), 0);
  await db.as(U.stranger, 'select public.publish_pharmacy($1)', [id]);
  await edit(`form_20_number = 'FAKE'`);
  await check(id, false, 'Wrong number');
  assert.equal(await live(), 0, 'sending back hides the page');
  await refused(db.as(U.stranger, 'select public.publish_pharmacy($1)', [id]), /has to be checked/);
  await db.system('delete from public.pharmacies where id = $1', [id]);
});

test('the activity log names who did it, counts items, and cannot be changed', async () => {
  await db.as(U.staffA, `insert into public.medicines (pharmacy_id, sku_code, brand_name, generic_name, category, schedule_class, stock_status, mrp)
    select $1, 'L' || n, 'Log ' || n, 'x', 'OTC', 'OTC', 'in_stock', 5 from generate_series(1, 12) n`, [A]);
  const [last] = await rows(U.staffA, 'select actor_name, summary, item_count from public.activity_log order by id desc limit 1');
  assert.deepEqual(last, { actor_name: 'Staff A', summary: 'Added 12 medicines.', item_count: 12 });
  for (const sql of [`update public.activity_log set summary = 'x'`, 'delete from public.activity_log', `insert into public.activity_log (pharmacy_id, actor_name, action, entity_type, summary) values ('${A}', 'x', 'x', 'store', 'x')`])
    await refused(db.as(U.ownerA, sql), DENIED);
});

test('nothing else is open: every table has row rules, and only the listed functions can be called', async () => {
  const open = (await db.system(`select relname from pg_class where relnamespace = 'public'::regnamespace and relkind in ('r', 'v', 'm') and not relrowsecurity`)).rows;
  assert.deepEqual(open, []);
  const callable = async (role) => (await db.system(`select proname from pg_proc where pronamespace in ('public'::regnamespace, 'private'::regnamespace) and has_function_privilege($1, oid, 'execute') order by proname::text collate "C"`, [role])).rows.map((r) => r.proname);
  assert.deepEqual(await callable('anon'), ['hospital_prices', 'live_pharmacies', 'may_upload_prescription', 'open_forms', 'plan_prices', 'submit_inquiry', 'submit_order', 'today', 'withdraw_inquiry']);
  assert.deepEqual(await callable('authenticated'), ['accept_invitations', 'accept_medicine_terms', 'admin_add_to_medicine_list', 'admin_check', 'admin_create_pharmacy', 'admin_finish_medicine_list', 'admin_set_own_address', 'admin_set_suspended', 'admin_start_medicine_list', 'confirm_stock', 'hospital_prices', 'import_stock', 'is_admin', 'live_pharmacies', 'may_upload_prescription',
    'my_invitations', 'my_pharmacies', 'open_forms', 'owned_pharmacies', 'paid_pharmacies', 'plan_prices', 'publish_pharmacy', 'review_order', 'send_for_check', 'sign_yearly_audit', 'start_pharmacy', 'submit_inquiry', 'submit_order', 'suggest_medicines', 'today', 'unpublish_pharmacy', 'withdraw_inquiry']);
  const loose = (await db.system(`select proname from pg_proc where pronamespace in ('public'::regnamespace, 'private'::regnamespace) and proowner = 'migrator'::regrole and not coalesce(proconfig::text like '%search_path%', false)`)).rows;
  assert.deepEqual(loose, [], 'every function pins its search path');
});

test('an admin reads what was done at a pharmacy, but nothing about its customers', async () => {
  const kinds = async (who) => (await rows(who, 'select distinct entity_type k from public.activity_log where pharmacy_id = $1', [B])).map((r) => r.k);
  const own = await kinds(U.ownerB);
  assert.ok(own.includes('inquiry') || own.includes('rx_order'), 'there is something to hide');
  const seen = await kinds(U.admin);
  assert.ok(seen.includes('tier') && seen.includes('store') && seen.includes('people'));
  assert.ok(!seen.includes('inquiry') && !seen.includes('rx_order'));
  assert.equal(await count(U.stranger, 'activity_log'), 0);
});

test('the app and the database agree on what is missing', async () => {
  const compare = async (say) => {
    const [store] = (await db.system('select * from public.store_profiles where pharmacy_id = $1', [C])).rows;
    const [pharmacist] = (await db.system('select * from public.pharmacists where pharmacy_id = $1', [C])).rows;
    const [{ n }] = (await db.system('select count(*)::int n from public.medicines where pharmacy_id = $1', [C])).rows;
    const [{ m }] = (await db.system('select private.missing_details($1, true) m', [C])).rows;
    const app = missingDetails(
      { ...fromRow(store, STORE_COLUMNS), stockLastUpdatedAt: store.stock_last_updated_at ? 'yes' : '' },
      { ...fromRow(pharmacist, PHARMACIST_COLUMNS), photoUrl: pharmacist.photo_path || null },
      n
    ).map((g) => g.label);
    assert.deepEqual(app.sort(), m.sort(), say);
    return app.length;
  };
  const C = (await rows(U.admin, `select public.admin_create_pharmacy('store-c', 'C', 'c@example.com', 'pro', private.today() + 30) id`))[0].id;
  const store = (set) => db.system(`update public.store_profiles set ${set} where pharmacy_id = $1`, [C]);
  assert.ok((await compare('nothing given')) > 8);
  await store(`entity_type = 'pvt_ltd'`);
  await compare('a company');
  await store(`entity_type = 'llp', licence_title = 'Drugstore', premises_address = '   '`);
  await compare('a drugstore, with a blank address');
  await store(`licence_title = 'Pharmacy', form_20_number = 'F', licence_holder_name = 'H', premises_address = '1 Road', revenue_district = 'Varanasi'`);
  await compare('only the pharmacist and stock');
  await db.system(`update public.pharmacists set full_name = 'P', registration_number = 'R', photo_path = 'x' where pharmacy_id = $1`, [C]);
  await db.system(ADD, [C, 'C1', 'Balm', 'Menthol', 'OTC', 'OTC', 50, 50]);
  assert.equal(await compare('stock not confirmed'), 1);
  await store(`stock_last_updated_at = now(), stock_confirmed_by = 'P'`);
  assert.equal(await compare('complete'), 0);
});

test('a stock file is saved whole or not at all, by the pharmacy’s own people only', async () => {
  const D = (await rows(U.admin, `select public.admin_create_pharmacy('store-d', 'D', 'd@example.com', 'starter', private.today() + 30) id`))[0].id;
  for (const [who, role] of [[U.ownerA, 'owner'], [U.staffA, 'staff']])
    await db.system(`insert into public.members (pharmacy_id, user_id, role, display_name) values ($1, $2, $3, 'Dee')`, [D, who, role]);
  const number = (v) => (v === null ? null : Number(v));
  const list = async () =>
    (await db.system('select * from public.medicines where pharmacy_id = $1 order by sku_code', [D])).rows.map((r) =>
      toMedicine({ ...r, mrp: number(r.mrp), selling_price: number(r.selling_price), prior_price_30d: number(r.prior_price_30d) })
    );
  const send = (who, lines, remove = [], pharmacy = D) => db.as(who, 'select public.import_stock($1, $2, $3)', [pharmacy, JSON.stringify(lines), remove]);
  // The same steps as the import screen.
  const lines = (saved, csv) => {
    const { items, leftOut } = readCsv(`sku_code,brand_name,generic_name,category,schedule_class,quantity_available,mrp,selling_price,prior_price_30d\n${csv}`, saved);
    assert.deepEqual(leftOut, []);
    return items.map((i) => {
      const before = saved.find((m) => m.id === i.id);
      return { ...changedColumns(i, before), ...(before && { id: before.id }) };
    });
  };

  await send(U.staffA, lines([], 'A1,Balm,Menthol,OTC,OTC,4,50,,\nB1,Syrup,Honey,OTC,OTC,0,90,80,85\nC1,Pregeb,Pregabalin,Prescription,H,9,120,,'));
  const first = await list();
  assert.deepEqual(first.map((m) => [m.skuCode, m.stockStatus, m.quantityAvailable, m.sellingPrice, m.scheduleClass]),
    [['A1', 'in_stock', 4, 0, 'OTC'], ['B1', 'out_of_stock', 0, 80, 'OTC'], ['C1', 'in_stock', 9, 0, 'H1']]);
  assert.deepEqual(lines(first, 'A1,Balm,Menthol,OTC,OTC,4,50,,\nB1,Syrup,Honey,OTC,OTC,0,90,80,85').map((l) => Object.keys(l)), [['id'], ['id']], 'the same file changes nothing');

  // A colleague edits something else while the file is open.
  await db.as(U.ownerA, `update public.medicines set description = 'Kept' where id = $1`, [first[0].id]);
  const second = lines(first, 'a1,,,,,2,,,\nD1,Gauze,Cotton,Medical Device,OTC,3,20,,');
  await send(U.staffA, second, [first[1].id]);
  const after = await list();
  assert.deepEqual(after.map((m) => [m.skuCode, m.quantityAvailable, m.description]), [['A1', 2, 'Kept'], ['C1', 9, ''], ['D1', 3, '']]);
  assert.deepEqual((await rows(U.staffA, 'select summary from public.activity_log where pharmacy_id = $1 order by id desc limit 3', [D])).map((r) => r.summary),
    ['Added Gauze (D1).', 'Updated Balm (A1).', 'Removed Syrup (B1).']);

  // Anything wrong undoes all of it, the removals too.
  await refused(send(U.staffA, second), /changed while you were reading/);
  await refused(send(U.staffA, [{ id: first[1].id, mrp: 1 }], [after[1].id]), /changed while you were reading/);
  await refused(send(U.staffA, [{ id: after[0].id, selling_price: 60 }], [after[1].id]), /price_within_mrp/);
  await refused(send(U.staffA, { not: 'a list' }), /could not be read/);
  assert.deepEqual(await list(), after);

  // Nobody reaches another pharmacy, whichever way they ask.
  const [theirs] = (await db.system('select id, brand_name from public.medicines where pharmacy_id = $1 limit 1', [A])).rows;
  await refused(send(U.ownerB, []), /don’t have access/);
  await refused(send(U.admin, []), /don’t have access/);
  await refused(send(null, []), DENIED);
  await refused(send(U.staffA, [{ id: theirs.id, brand_name: 'Taken' }]), /changed while you were reading/);
  await send(U.staffA, [{ id: after[0].id, pharmacy_id: B, sku_code: 'MOVED', quantity_available: 1 }], [theirs.id]);
  assert.deepEqual((await db.system('select id, brand_name from public.medicines where id = $1', [theirs.id])).rows, [theirs]);
  assert.deepEqual((await list()).map((m) => [m.skuCode, m.quantityAvailable]), [['A1', 1], ['C1', 9], ['D1', 3]]);

  await setPaid(D, -1, 'growth');
  await refused(send(U.ownerA, [], [after[0].id]), /plan has ended/);
});

test('every stock file and shelf check is kept, and nobody can change the record', async () => {
  const E = (await rows(U.admin, `select public.admin_create_pharmacy('store-history', 'H', 'h@example.com', 'starter', null) id`))[0].id;
  await db.system(`insert into public.members (pharmacy_id, user_id, role, display_name) values ($1, $2, 'staff', 'Dee')`, [E, U.staffA]);
  const history = (who = U.staffA) => rows(who, 'select * from public.stock_updates where pharmacy_id = $1 order by id', [E]);
  const medicine = (code) => changedColumns(readCsv(`sku_code,brand_name,generic_name,category,schedule_class,quantity_available,mrp\n${code},Med ${code},x,OTC,OTC,5,10`).items[0]);
  const send = (lines, remove = [], file = {}) => db.as(U.staffA, 'select public.import_stock($1, $2, $3, $4)', [E, JSON.stringify(lines), remove, JSON.stringify(file)]);
  const columns = { sku_code: 'Item Code', mrp: 'M.R.P.' };

  await send([medicine('A'), medicine('B'), medicine('C')], [], { name: 'closing.csv', columns, left_out: 2 });
  const ids = Object.fromEntries((await db.system('select id, sku_code from public.medicines where pharmacy_id = $1', [E])).rows.map((r) => [r.sku_code, r.id]));
  await send([{ id: ids.A, stock_status: 'out_of_stock', quantity_available: 0 }, { id: ids.B, mrp: 12 }, medicine('D')], [ids.C], { name: 'x'.repeat(300), columns: 'nonsense', left_out: 'many' });
  await send([], [], { name: 'nothing.csv' });
  const files = await history();
  assert.deepEqual(files.map((f) => [f.kind, f.actor_name, f.file_name.length, f.medicine_count, f.added, f.updated, f.sold_out, f.removed, f.left_out, f.has_list]),
    [['file', 'Dee', 11, 3, 3, 0, 0, 0, 2, false], ['file', 'Dee', 200, 3, 1, 2, 1, 1, 0, false]], 'a file that changes nothing is not listed');
  assert.deepEqual(files.map((f) => f.matching), [columns, null]);

  // Two checks on one day keep one copy. The day before keeps its own, and a copy older than a year goes.
  const check = (name) => db.as(U.staffA, 'select public.confirm_stock($1, $2)', [E, name]);
  const backdate = (name, days) => db.system(`update public.stock_updates set created_at = now() - make_interval(days => $2), list = '[]' where pharmacy_id = $1 and checked_by = $3`, [E, days, name]);
  for (const name of ['Long ago', 'Yesterday', 'Morning']) await check(name);
  await backdate('Long ago', 400);
  await backdate('Yesterday', 1);
  await check('Evening');
  const checks = (await history()).filter((u) => u.kind === 'check');
  assert.deepEqual(checks.map((c) => [c.checked_by, c.has_list]), [['Long ago', false], ['Yesterday', true], ['Morning', false], ['Evening', true]]);
  assert.deepEqual(checks.at(-1).list, [['A', 'Med A', 'out_of_stock', 0, 10, null], ['B', 'Med B', 'in_stock', 5, 12, null], ['D', 'Med D', 'in_stock', 5, 10, null]]);

  for (const who of [U.ownerB, U.stranger]) assert.equal((await history(who)).length, 0);
  await refused(history(null), DENIED);
  for (const who of [U.staffA, U.admin, null]) {
    await refused(db.as(who, `update public.stock_updates set checked_by = 'Someone'`), DENIED);
    await refused(db.as(who, 'delete from public.stock_updates'), DENIED);
    await refused(db.as(who, `insert into public.stock_updates (pharmacy_id, kind, actor_name, medicine_count) values ($1, 'check', 'x', 1)`, [E]), DENIED);
    await refused(db.as(who, 'select private.my_name($1)', [E]), /permission denied/);
  }
});

test('the app knows every medicine column and every stock rule', async () => {
  const columns = (await db.system(`select attname from pg_attribute where attrelid = 'public.medicines'::regclass and attnum > 0 and not attisdropped`)).rows.map((r) => r.attname);
  assert.deepEqual(// PTC is the selling price, so its own column is not used.
    [...Object.values(MEDICINE_COLUMNS), 'ptc', 'id', 'pharmacy_id', 'sku_key', 'is_imported', 'created_at', 'updated_at'].sort(), columns.sort());
  const rules = (await db.system(`select conname from pg_constraint where conrelid = 'public.medicines'::regclass and contype in ('c', 'u')`)).rows.map((r) => r.conname);
  assert.ok(rules.length > 5);
  for (const name of rules) assert.ok(brokenRule(`new row for relation "medicines" violates check constraint "${name}"`), name);
});

test('a stock file is read exactly, and says what it could not read', () => {
  const read = (body) => readCsv(`sku_code,brand_name,generic_name,category,schedule_class,quantity_available,mrp,best_before_date,description\n${body}`);
  const why = (body) => [read(body).error, ...read(body).leftOut.map((l) => l.text)].join();
  const rest = 'x,OTC,OTC,1,10';
  assert.deepEqual(
    read(`A,"Balm, ""Big""",${rest},31/03/2028,"two\nlines"\nB,4" bandage,${rest},,`).items.map((m) => [m.brandName, m.bestBeforeDate, m.description]),
    [['Balm, "Big"', '2028-03-31', 'two\nlines'], ['4" bandage', '', '']]
  );
  assert.match(why(`A,"Balm,${rest}\nB,Next,${rest}`), /never closed/);
  assert.match(why(`A,Balm,${rest},2028-02-31,`), /Row 2, Balm: best-before date/);
  assert.match(why(`\nA,Balm,x,OTC,OTC,1.5,10`), /Row 3, Balm: quantity “1.5” is not a whole number/);
  assert.match(why(`A,Balm,x,OTC,OTC,1,999999999`), /too large/);
  assert.match(why(`A,${'b'.repeat(201)},${rest}`), /longer than 200/);
});

test('PTC in a file is the selling price', () => {
  const match = (headings) => guessColumns(readTable(`${headings}\nA,Balm,40,45`));
  assert.equal(match('Code,Name,PTR,PTC').selling_price, 'PTC');
  assert.equal(match('sku_code,brand_name,ptr,ptc').selling_price, 'ptc');
  assert.equal(match('sku_code,brand_name,selling_price,ptc').selling_price, 'selling_price', 'a list downloaded before PTC was dropped');
  const [item] = readCsv('sku_code,brand_name,generic_name,category,schedule_class,quantity_available,mrp,ptr,ptc,prior_price_30d\nA,Balm,x,OTC,OTC,1,50,40,45,45').items;
  assert.deepEqual([item.ptr, item.sellingPrice], [40, 45]);
});

test('files from billing programs are read with their own headings', () => {
  const table = readTable([
    'KASHI MEDICOS,,,,,,',
    'Closing stock as on 01/01/2027,,,,,,',
    'Item Code,Item Name,Salt,Category,Expiry,M.R.P.,Closing Stock,Rate',
    '101,Dolo 650,Paracetamol,TABLETS,03/28,30.50,20,21',
    '101,Dolo 650,Paracetamol,TABLETS,Dec-27,31,0,21',
    '101,Dolo 650,Paracetamol,TABLETS,06/2028,31,15,22',
    '102,Balm,Menthol,GEL,31/12/2027,"1,050",4,9',
    '103,Other,Salt,TABLETS,,10,2,9',
    '103,Not the same,Salt,TABLETS,,10,2,9',
    ',No code,Salt,TABLETS,,10,2,9',
  ].join('\r\n'));
  const match = guessColumns(table);
  assert.deepEqual(match, { sku_code: 'Item Code', brand_name: 'Item Name', generic_name: 'Salt', quantity_available: 'Closing Stock', mrp: 'M.R.P.', best_before_date: 'Expiry' },
    'their category means something else, and a rate may be the cost');
  assert.equal(isOurs(table), false);

  // A file without a type and schedule can only update medicines that are already listed.
  assert.ok(readStock(table, match, []).leftOut.some((l) => /schedule is missing; category is missing/.test(l.text)));
  const saved = readCsv(`sku_code,brand_name,generic_name,category,schedule_class,quantity_available,mrp
101,Dolo 650,Paracetamol,OTC,OTC,1,30
102,Balm,Menthol,OTC,OTC,1,1000
103,Other,Salt,OTC,OTC,1,10
104,Gone,Salt,OTC,OTC,1,10
105,No code,Salt,OTC,OTC,1,10`).items;
  const { items, leftOut, combined, absent } = readStock(table, match, saved);
  assert.deepEqual(items.map((m) => [m.skuCode, m.quantityAvailable, m.mrp, m.bestBeforeDate]),
    [['101', 35, 30.5, '2028-03-31'], ['102', 4, 1050, '2027-12-31'], ['103', 2, 10, '']], 'batches are added up');
  assert.deepEqual(combined, ['Dolo 650']);
  assert.deepEqual(leftOut.map((l) => l.text.slice(0, 21)), ['Row 10: Add a code. W', 'Row 9, Not the same: '], 'rows count from the top of the sheet');
  assert.deepEqual(absent.map((m) => m.brandName), ['Gone'], 'a row that was left out is still in the file');

  // Next week the same headings are recognised, in any order. A file without one of them is matched by hand.
  assert.equal(matchedBefore(readTable('Expiry,Item Name,Closing Stock,M.R.P.,Item Code,Salt\n,a,1,1,1,s'), [{ sku_code: 'X' }, match]), match);
  assert.equal(matchedBefore(readTable('Item Name,Item Code\na,1'), [match]), undefined);
});

test('a stock list goes out and comes back unchanged', () => {
  const list = readCsv(`sku_code,brand_name,generic_name,category,schedule_class,quantity_available,mrp,selling_price,prior_price_30d,gst_rate,best_before_date
A,"Balm, ""Big""",मेन्थॉल,OTC,OTC,3,50,45,48,5,31/03/2028
B,Telma,Telmisartan,Prescription,H,0,100,,,,`).items;
  assert.equal(list.length, 2);
  const back = readTable(`\uFEFF${stockCsv(list)}`);
  assert.ok(isOurs(back));
  const again = readStock(back, guessColumns(back), list);
  assert.deepEqual(again.items.map((m) => changedColumns(m, list.find((l) => l.id === m.id))), [{}, {}]);
  // Rows that were left out come back with a note in front, which is ignored.
  const fix = leftOutCsv(readCsv('sku_code,brand_name,generic_name,category,schedule_class,quantity_available,mrp\nZ,Zed,Salt,OTC,OTC,2,').leftOut);
  assert.match(fix, /^what_to_fix,sku_code.*\n"?Row 2, Zed: MRP is missing/);
  assert.equal(readCsv(fix.replace(',2,,', ',2,15,')).items[0].mrp, 15);
});

test('files in other encodings and shapes', () => {
  const utf16 = new Uint8Array(Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from('Code\tName\tQty\tMRP\n1\tदवा\t2\t10', 'utf16le')]));
  assert.deepEqual(readTable(decodeFile(utf16)), { headings: ['Code', 'Name', 'Qty', 'MRP'], rows: [{ number: 2, cells: ['1', 'दवा', '2', '10'] }] });
  assert.equal(decodeFile(new Uint8Array([0x63, 0x61, 0x66, 0xe9])), 'café');
  assert.deepEqual(readTable('Code;Code;;Name\n1;2;3;4').headings, ['Code', 'Code (2)', 'Column 3', 'Name']);
  assert.match(readTable('PK\u0003\u0004xl').error, /Save As/);
  assert.match(readTable('<html><table>').error, /Save As/);
  assert.match(readTable('Code,Name').error, /heading row and at least one/);
});

// Made up, in the shape of the government's package.
const PACKAGE = new Map([
  ['ProductMaster.txt', 'Identifier\tProduct Name\r\n1\tTestol\r\n2\tTestol-H\r\n3\tTestolin\r\n4\tTest 10 DT\r\n5\tI.V Sample\r\n'],
  ['SupplierMaster.txt', 'Identifier\tSupplier Name\tCountry\r\n1\tSample  Labs Limited\t\r\n'],
  ['DrugFormMaster.txt', 'Identifier\tDose Form\t\r\n1\tOral tablet\r\n2\tPowder for solution for injection\r\n3\tCutaneous cream\r\n'],
  [
    'GenericMaster.txt',
    'Identifier\tGeneric Name\tDose Form\r\n1\tAcetaminophen 650 mg oral tablet\t1\r\n2\tAmoxicillin 500 mg and clavulanic acid (as clavulanate potassium) 125 mg oral tablet\t1\r\n' +
      '3\tCeftriaxone (as ceftriaxone sodium) 1 g powder for solution for injection vial\t2\r\n4\tAcetaminophen 1.5 mg oral tablet\t1\r\n',
  ],
  [
    'BrandMaster.txt',
    'Identifier\tBrand Name\tProduct Identifier\tSupplier Identifier\tGeneric Identifier\tlast_updated_on\r\n' +
      ['1\t1\t1\t20260101', '1\t1\t1\t20261214', '1\t1\t4\t20250101', '2\t1\t2\t20250101', '3\t1\t1\t20250101', '5\t1\t3\t20250101', '1\t1\t99\t20250101'].map((r, i) => `${i}\tx\t${r}`).join('\r\n'),
  ],
]);

test('the government’s medicine names become what a pack in India says', () => {
  assert.deepEqual(readSalts('Acetaminophen 325 mg/1 each and ibuprofen 400 mg/1 each oral tablet', 'Oral tablet'), [['Paracetamol', '325 mg'], ['Ibuprofen', '400 mg']]);
  assert.deepEqual(readSalts('Pantoprazole (as pantoprazole sodium) 40 mg gastro-resistant and prolonged-release oral capsule', 'Gastro-resistant and prolonged-release oral capsule'), [['Pantoprazole', '40 mg']]);
  // A bracket that names another salt is not dropped.
  assert.deepEqual(readSalts('Metoprolol tartrate (as metoprolol succinate) 25 mg oral tablet', 'Oral tablet'), [['Metoprolol tartrate (as metoprolol succinate)', '25 mg']]);
  assert.deepEqual(readSalts('Norepinephrine 2 microgram/1 mL solution for injection', 'Solution for injection'), [['Noradrenaline', '2 mcg/mL']]);
  assert.deepEqual(['Oral tablet', 'Cutaneous cream', 'Powder for solution for injection', 'Eye drops', 'Oral gel'].map(shortForm), ['Tablet', 'Cream', 'Powder for injection', 'Eye drops', 'Oral gel']);

  assert.equal(brandWithStrength({ name: 'Testol', strength: '650 mg' }), 'Testol 650 mg');
  for (const [name, strength] of [['Test 10 DT', '10 mg'], ['Testol-H', '12.5 mg + 40 mg'], ['Testol', '120 mg/5 mL'], ['Testol', '']]) assert.equal(brandWithStrength({ name, strength }), name);

  const { medicines, leftOut, sourceDay } = readMedicineList(PACKAGE);
  assert.deepEqual([medicines.length, leftOut, sourceDay], [5, 1, '2026-12-14'], 'the repeat is dropped and the one without a salt is counted');
  assert.deepEqual(medicines[2], { name: 'Testol-H', manufacturer: 'Sample Labs Limited', genericName: 'Amoxicillin 500 mg + Clavulanic acid 125 mg', dosageForm: 'Tablet', strength: '500 mg + 125 mg' });
  assert.throws(() => readMedicineList(new Map([...PACKAGE, ['BrandMaster.txt', 'Something else']])), /BrandMaster.txt is missing or has different headings/);
});

test('choosing a medicine fills in nothing that only the pack can say', () => {
  const m = { name: 'Testol', genericName: 'Cefixime 200 mg', manufacturer: 'Sample Labs', dosageForm: 'Tablet', strength: '200 mg' };
  assert.deepEqual(Object.keys(fillFrom(m)).sort(), ['brandName', 'dosageForm', 'genericName', 'manufacturer', 'strength']);
  assert.equal(fillFrom({ ...m, genericName: 'Pregabalin 75 mg' }).scheduleClass, 'H1');

  assert.equal(h1Salt('Cefixime 200 mg', 'Tablet'), 'cefixime');
  assert.equal(h1Salt('Moxifloxacin 5 mg/mL', 'Eye drops'), 'moxifloxacin');
  assert.equal(h1Salt('Moxifloxacin 5 mg/g', 'Ointment'), null);
  assert.equal(h1Salt('Dihydrocodeine 30 mg', 'Tablet'), null);
  assert.equal(h1Salt('Paracetamol 650 mg', 'Tablet'), null);
});

test('a banned combination is caught in any order, with strengths between the salts', () => {
  const banned = (genericName) => validateMedicineItem({ brandName: 'X', genericName, description: '', warningNote: '', mrp: 1, sellingPrice: 1, dpcoCeilingPrice: null }).filter((i) => i.category === 'BANNED_FDC').length;
  assert.equal(banned('Nimesulide + Paracetamol + Caffeine'), 1);
  assert.equal(banned('Caffeine 30 mg + Nimesulide 100 mg + Paracetamol 325 mg'), 1);
  assert.equal(banned('Chlorpheniramine maleate 4 mg/5 mL + Codeine phosphate 10 mg/5 mL'), 1);
  assert.equal(banned('Aceclofenac 100 mg + Paracetamol 325 mg'), 0);
  assert.equal(banned('Dihydrocodeine 10 mg + Chlorpheniramine 4 mg'), 0);
});

test('the register names each sub-licence, and a name can’t run as a formula', () => {
  const row = { storeName: '=HYPERLINK("x")', licenceHolder: 'Sample, Holder', address: '1 Road', web: 'https://example.com/site/a', acceptedOn: '2027-01-01', acceptedBy: 'Owner', termsVersion: 1 };
  const [heading, line] = registerCsv([row], '2026-12-14').split('\n');
  assert.equal(heading.split(',').length, 9);
  assert.equal(line, `"'=HYPERLINK(""x"")","Sample, Holder",1 Road,https://example.com/site/a,DawaReady,"Common Drug Codes for India, 2026-12-14",2027-01-01,Owner,1`);
  for (const { title, text } of TERMS) assert.ok(title && text);
});

test('only an admin replaces the medicine list, and only pharmacies search it', async () => {
  const { medicines } = readMedicineList(PACKAGE);
  const packed = (list) => JSON.stringify(list.map((m) => [m.name, m.genericName, m.manufacturer, m.dosageForm, m.strength]));
  const start = async (who = U.admin) => (await rows(who, `select public.admin_start_medicine_list('2026-12-14') id`))[0].id;
  const add = (id, list, who = U.admin) => db.as(who, 'select public.admin_add_to_medicine_list($1, $2)', [id, packed(list)]);
  const finish = (id, n, who = U.admin) => db.as(who, 'select public.admin_finish_medicine_list($1, $2)', [id, n]);
  const find = async (text, who = U.staffA, pharmacy = A) => (await rows(who, 'select * from public.suggest_medicines($1, $2)', [pharmacy, text])).map((m) => `${m.name} ${m.strength}`);

  const accept = (who, pharmacy, version = TERMS_VERSION) => db.as(who, 'select public.accept_medicine_terms($1, $2)', [pharmacy, version]);

  // The list holds SNOMED CT terms, so nobody searches it before the owner has taken the sub-licence.
  await refused(find('testol'), /owner has to accept/);
  await refused(accept(U.staffA, A), /Only the owner/);
  for (const who of [U.ownerB, U.stranger, U.admin]) await refused(accept(who, A), /don’t have access/);
  await refused(accept(null, A), DENIED);
  for (const version of [TERMS_VERSION - 1, TERMS_VERSION + 1, null]) await refused(accept(U.ownerA, A, version), /terms have changed/);
  // A new pharmacy still has both details blank. The register can't name it without them.
  await complete(U.ownerA, A);
  const fresh = (await db.as(U.stranger, `select public.start_pharmacy('terms-store', 'Terms Store', 'Terms Owner') id`)).rows[0].id;
  for (const set of [`licence_holder_name = ' '`, `licence_holder_name = 'H'`, `licence_holder_name = '', premises_address = '1 Road'`]) {
    await db.as(U.stranger, `update public.store_profiles set ${set} where pharmacy_id = $1`, [fresh]);
    await refused(accept(U.stranger, fresh), /licence holder and the licensed address first/);
  }
  await db.system('delete from public.pharmacies where id = $1', [fresh]);
  await accept(U.ownerA, A);
  await accept(U.ownerA, A);
  const agreed = async (who) => rows(who, 'select pharmacy_id, terms_version, accepted_name from public.medicine_list_agreements');
  const expected = [{ pharmacy_id: A, terms_version: TERMS_VERSION, accepted_name: 'Owner A' }];
  for (const who of [U.ownerA, U.staffA, U.admin]) assert.deepEqual(await agreed(who), expected);
  for (const who of [U.ownerB, U.stranger]) assert.deepEqual(await agreed(who), []);
  await refused(agreed(null), DENIED);
  for (const sql of ['delete from public.medicine_list_agreements', 'update public.medicine_list_agreements set terms_version = 9', `insert into public.medicine_list_agreements values ('${B}', 1, null, 'x')`, 'select accepted_by from public.medicine_list_agreements'])
    await refused(db.as(U.ownerA, sql), DENIED);
  assert.equal((await db.system(`select count(*)::int n from public.activity_log where action = 'MEDICINE_TERMS'`)).rows[0].n, 1, 'accepting twice is one entry');
  // Each pharmacy needs its own.
  await refused(find('testol', U.ownerB, B), /owner has to accept/);
  await refused(find('testol', U.ownerB, A), /don’t have access/);

  assert.deepEqual(await find('testol'), [], 'nothing before the first list');
  for (const who of [U.ownerA, U.stranger]) await refused(start(who), /Only a platform admin/);
  await refused(start(null), DENIED);

  const first = await start();
  await refused(add(first, medicines, U.ownerA), /Only a platform admin/);
  await refused(finish(first, 5, U.ownerA), /Only a platform admin/);
  await add(first, medicines.slice(0, 3));
  await refused(finish(first, 5), /did not arrive/);
  assert.deepEqual(await find('testol'), [], 'not searched until all of it is there');
  await add(first, medicines.slice(3));
  await finish(first, 5);
  await refused(add(first, medicines), /stopped or replaced/);

  // The name typed in full comes first, then longer names.
  assert.deepEqual(await find('testol'), ['Testol 1.5 mg', 'Testol 650 mg', 'Testol-H 500 mg + 125 mg', 'Testolin 650 mg']);
  assert.deepEqual(await find('TESTOL 65'), ['Testol 650 mg']);
  assert.deepEqual(await find('testol 1.5'), ['Testol 1.5 mg']);
  for (const text of ['testol h', 'testolh', 'Testol-H 500']) assert.deepEqual(await find(text), ['Testol-H 500 mg + 125 mg'], text);
  assert.deepEqual(await find('iv sam'), ['I.V Sample 1 g']);
  // The last word is left off when it fits nothing, but another brand is never offered instead.
  assert.equal((await find('testol 625')).length, 3);
  for (const text of ['testo 52', 'i.v 52']) assert.deepEqual(await find(text), [], text);
  for (const text of ['te', '', '   ', '%%%', '...', null]) assert.deepEqual(await find(text), [], String(text));

  await refused(find('testol', U.stranger), /don’t have access/);
  await refused(find('testol', null), DENIED);
  for (const who of [U.admin, U.ownerA, null]) await refused(rows(who, 'select * from public.medicine_list'), DENIED);
  assert.equal(await count(U.admin, 'medicine_list_versions'), 1);
  // A pharmacy sees the day of the list, which the licence asks to be shown, but not who loaded it.
  assert.equal(await count(U.ownerA, 'medicine_list_versions'), 1);
  assert.equal(await count(U.stranger, 'medicine_list_versions'), 0);
  await refused(rows(U.ownerA, 'select loaded_by from public.medicine_list_versions'), DENIED);

  const second = await start();
  await add(second, medicines.slice(0, 1));
  assert.equal((await find('testol')).length, 4, 'the old list is used while the new one arrives');
  await finish(second, 1);
  assert.deepEqual(await find('testol'), ['Testol 650 mg']);
  assert.equal((await db.system('select count(*)::int n from public.medicine_list')).rows[0].n, 1, 'the old list is gone');
});
