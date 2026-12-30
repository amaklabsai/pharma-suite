// A throwaway Postgres in memory with the parts of Supabase our rules lean on. Nothing here touches the real project.
import { readFileSync, readdirSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

const migrations = new URL('../migrations/', import.meta.url);

const SUPABASE_PARTS = `
  create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
  -- Like Supabase's own "postgres": skips row rules but is not a superuser.
  create role migrator nologin bypassrls;
  grant anon, authenticated to migrator;
  create schema auth; create schema storage;
  create table auth.users (id uuid primary key, email text, email_confirmed_at timestamptz);
  create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
  create function auth.uid() returns uuid language sql stable as $$ select nullif(auth.jwt() ->> 'sub', '')::uuid $$;
  create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
  create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text references storage.buckets, name text, unique (bucket_id, name));
  alter table storage.objects enable row level security;
  grant usage, create on schema storage to migrator;
  alter table storage.objects owner to migrator; alter table storage.buckets owner to migrator;
  grant usage on schema auth, storage to anon, authenticated, migrator;
  grant all on storage.objects to anon, authenticated;
  grant select, references on auth.users to migrator;
  grant usage, create on schema public to migrator;
  grant usage on schema public to anon, authenticated;
  -- Supabase's generous defaults for new things. Our migrations must close them.
  alter default privileges for role migrator in schema public grant all on tables to anon, authenticated;
  alter default privileges for role migrator in schema public grant all on sequences to anon, authenticated;
  alter default privileges for role migrator in schema public grant all on functions to anon, authenticated;
`;

export async function openDatabase() {
  const db = await PGlite.create();
  await db.exec(SUPABASE_PARTS);
  await db.exec(`do $$ begin execute format('grant create on database %I to migrator', current_database()); end $$`);
  await db.exec('set role migrator');
  for (const file of readdirSync(migrations).filter((f) => f.endsWith('.sql')).sort()) {
    await db.exec(`begin;\n${readFileSync(new URL(file, migrations), 'utf8')}\ncommit;`);
  }
  await db.exec('reset role');

  /** Runs one statement the way the API would. who is null for a visitor, or a user id. */
  const as = (who, sql, params = [], method = 'otp') =>
    db.transaction(async (tx) => {
      const claims = who ? { sub: who, role: 'authenticated', amr: [{ method }] } : { role: 'anon' };
      await tx.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify(claims)]);
      await tx.exec(`set local role ${who ? 'authenticated' : 'anon'}`);
      return tx.query(sql, params);
    });
  /** Outside the rules, for setting up and for checking what really happened. */
  const system = (sql, params = []) => db.query(sql, params);
  return { as, system, close: () => db.close() };
}
