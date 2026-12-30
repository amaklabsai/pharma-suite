import { Status, type Tone } from '@/components/ui';
import type { Membership } from '@/lib/access';

const STATUS: Record<Membership['pharmacy']['status'], [Tone, string]> = {
  live: ['ok', 'Page is live'],
  draft: ['warn', 'Draft, not public yet'],
  suspended: ['bad', 'Taken down by the platform'],
  unpaid: ['bad', 'Hidden, the plan has ended'],
};

export function PageStatus({ status, className }: { status: Membership['pharmacy']['status']; className?: string }) {
  const [tone, text] = STATUS[status];
  return (
    <Status tone={tone} className={className}>
      {text}
    </Status>
  );
}
