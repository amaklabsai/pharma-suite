import React from 'react';
import { Field, Segmented } from '@/components/ui';
import { TIER_LABELS } from '@/lib/compliance';
import { addMonths, renewedUntil, type PlanRow } from '@/lib/plan-dates';
import type { PackageTier } from '@/lib/types';

const TIERS: PackageTier[] = ['starter', 'growth', 'pro'];

export interface Plan {
  tier: PackageTier;
  /** Not asked for Starter, which is free. */
  paidUntil: string;
}

/** As the database wants it. */
export const toPlanRow = ({ tier, paidUntil }: Plan): PlanRow => ({ tier, paid_until: tier === 'starter' ? null : paidUntil });

/** `from` is the date already paid for. A new pharmacy has none, so its months count from today. */
export function PlanFields({ plan, onChange, today, from, error }: { plan: Plan; onChange: (plan: Plan) => void; today: string; from?: string; error?: string }) {
  const after = (months: number) => (from ? renewedUntil(from, today, months) : addMonths(today, months));
  return (
    <>
      <div>
        <p className="mb-1.5 font-medium">Package</p>
        <Segmented<PackageTier>
          label="Package"
          value={plan.tier}
          onChange={(tier) => onChange({ ...plan, tier })}
          options={TIERS.map((value) => ({ value, label: TIER_LABELS[value].name }))}
        />
        <p className="mt-1.5 text-[0.9375rem] leading-snug text-muted">{TIER_LABELS[plan.tier].tagline}{plan.tier === 'starter' && '. Free, with no end date.'}</p>
      </div>
      {plan.tier !== 'starter' && (
      <div>
        <Field label="Paid until" error={error} hint="The last paid day. Editing stops after it, and the public page closes 30 days later.">
          {(p) => <input {...p} type="date" className="input" value={plan.paidUntil} onChange={(e) => onChange({ ...plan, paidUntil: e.target.value })} />}
        </Field>
        <div className="mt-3 flex flex-wrap gap-2">
          {(
            [
              [1, '1 month'],
              [6, '6 months'],
              [12, '1 year'],
            ] as const
          ).map(([months, label]) => (
            <button key={months} type="button" className="btn btn-soft btn-sm" onClick={() => onChange({ ...plan, paidUntil: after(months) })}>
              {from ? `Add ${label}` : label}
            </button>
          ))}
        </div>
      </div>
      )}
    </>
  );
}
