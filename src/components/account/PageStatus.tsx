import { Status, type Tone } from '@/components/ui';
import type { PageState } from '@/lib/plan-dates';

const STATUS: Record<PageState, [Tone, string]> = {
  live: ['ok', 'Page is live'],
  draft: ['warn', 'Draft, not public yet'],
  waiting: ['blue', 'Waiting to be checked'],
  suspended: ['bad', 'Taken down by the platform'],
  unpaid: ['bad', 'Hidden, the plan has ended'],
};

export function PageStatus({ status, className }: { status: PageState; className?: string }) {
  const [tone, text] = STATUS[status];
  return (
    <Status tone={tone} className={className}>
      {text}
    </Status>
  );
}
