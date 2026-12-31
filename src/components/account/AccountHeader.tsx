import Link from 'next/link';
import { SignOutButton } from './SignOutButton';

export function AccountHeader({ home, label, email, className = '' }: { home: string; label: string; email?: string; className?: string }) {
  return (
    <header className="no-print border-b border-line">
      <div className={`wrap flex min-h-16 items-center gap-4 ${className}`}>
        <Link href={home} className="mr-auto shrink-0 py-3 font-semibold">
          {label}
        </Link>
        {email && (
          <>
            <span className="hidden min-w-0 truncate text-muted sm:block">{email}</span>
            <SignOutButton />
          </>
        )}
      </div>
    </header>
  );
}
