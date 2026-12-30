import Link from 'next/link';

export function NoAccess({ email }: { email: string }) {
  return (
    <>
      <h1 className="title">You don’t have access to this pharmacy</h1>
      <p className="mt-3 text-lg text-muted [overflow-wrap:anywhere]">
        You are signed in as {email}. Check the address, or ask the owner to invite you.
      </p>
      <Link href="/pharmacies" className="btn btn-primary mt-7">
        See your pharmacies
      </Link>
    </>
  );
}
