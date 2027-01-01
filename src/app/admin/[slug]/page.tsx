import type { Metadata } from 'next';
import Link from 'next/link';
import { PageStatus } from '@/components/account/PageStatus';
import { People } from '@/components/account/People';
import { AgreedPrice } from '@/components/admin/AgreedPrice';
import { CheckForm } from '@/components/admin/CheckForm';
import { OwnAddress } from '@/components/admin/OwnAddress';
import { PlanForm } from '@/components/admin/PlanForm';
import { TakeDown } from '@/components/admin/TakeDown';
import { Facts, Note } from '@/components/ui';
import { getPeople, getTakeDownReason } from '@/lib/access';
import { getAgreedPrice, getHistory, getPharmacy, requireAdmin } from '@/lib/admin';
import { ownUrl } from '@/lib/business';
import { TIER_LABELS, formatDateIN } from '@/lib/compliance';
import { NOT_PROVIDED } from '@/lib/disclosures';
import { coversOwnAddress, indianDate, paidUntil, toIndianDate } from '@/lib/plan-dates';
import { inRupees } from '@/lib/plans';
import { getPrices } from '@/lib/prices';

export const metadata: Metadata = { title: 'Manage a pharmacy' };

export default async function AdminPharmacyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const user = await requireAdmin(`/admin/${slug}`);
  const p = await getPharmacy(slug);
  const back = (
    <Link href="/admin" className="link">
      All pharmacies
    </Link>
  );
  if (!p) {
    return (
      <>
        {back}
        <h1 className="title mt-4">There is no pharmacy at this address</h1>
      </>
    );
  }

  const [{ people, invitations }, history, agreed, prices, takenDown] = await Promise.all([
    getPeople(p.id),
    getHistory(p.id),
    getAgreedPrice(p.id),
    getPrices(),
    p.suspended_at ? getTakeDownReason(p.id) : null,
  ]);
  const s = p.store_profiles;
  const given = (value: string | null) => value?.trim() || <span className="font-normal text-muted">{NOT_PROVIDED}</span>;
  const first = p.checked_at === null;
  const { tier } = p.plans;
  const listed = tier === 'growth' ? [prices.growthMonth, prices.growthYear] : [prices.proMonth, prices.proYear];
  const licence = (
    <section className="mt-14">
      <h2 className="heading">{p.toCheck ? (first ? 'Check this pharmacy' : 'Check the changed details') : 'Licence details'}</h2>
      <p className="mt-1 text-muted">
        Typed in by the owner. Compare them with the official record or a copy of the licence.
        {p.sent_at && p.toCheck && ` Waiting since ${formatDateIN(toIndianDate(p.sent_at))}.`}
      </p>
      <Facts
        className="mt-4 border-y border-line"
        items={[
          ['Title on the licence', given(s.licence_title)],
          ['Form 20', given(s.form_20_number)],
          ['Form 21', given(s.form_21_number)],
          ['Licence holder', given(s.licence_holder_name)],
          ['Licensing authority', given(s.licensing_authority)],
          ['Address', given([s.premises_address, s.revenue_district].filter((v) => v.trim()).join(', '))],
          ['Pharmacist', given(p.pharmacists.full_name)],
          ['Pharmacist’s registration', given(p.pharmacists.registration_number)],
          ['Registration valid until', p.pharmacists.registration_valid_upto ? formatDateIN(p.pharmacists.registration_valid_upto) : given(null)],
          ['Phone', given(s.phone)],
          ['Email', given(s.email)],
        ]}
      />
      {/* Keyed so the form starts again when the owner changes something. */}
      {p.sent_at && p.toCheck && <CheckForm key={p.sent_at} pharmacyId={p.id} sentAt={p.sent_at} first={first} live={p.page === 'live'} />}
    </section>
  );

  return (
    <div className="mx-auto max-w-3xl">
      {back}
      <h1 className="title mt-4 [overflow-wrap:anywhere]">{s.store_name}</h1>
      <PageStatus status={p.page} className="mt-2" />
      {takenDown && (
        <Note tone="bad" className="mt-6 [overflow-wrap:anywhere]">
          {takenDown}
        </Note>
      )}
      {p.check_note && (
        <Note tone="warn" className="mt-6">
          Sent back to the owner: {p.check_note}
        </Note>
      )}
      <Facts
        className="mt-6 border-y border-line"
        items={[
          [
            'Web address',
            p.page === 'live' ? (
              <Link key="a" href={`/site/${p.slug}`} className="link">
                {`/site/${p.slug}`}
              </Link>
            ) : (
              `/site/${p.slug}`
            ),
          ],
          ['Created', formatDateIN(toIndianDate(p.created_at))],
          ['Checked', p.checked_at ? formatDateIN(toIndianDate(p.checked_at)) : 'Not yet'],
          ['Published', p.published_at ? formatDateIN(toIndianDate(p.published_at)) : 'Not yet'],
        ]}
      />

      {p.toCheck && licence}

      <section className="mt-14">
        <h2 className="heading">Plan</h2>
        {p.daysLeft === null && (
          <Note tone="bad" className="mt-4">
            The plan ended on {formatDateIN(paidUntil(p.plans))}. The pharmacy can’t edit until you renew it or move it to Starter, which is free.
          </Note>
        )}
        {/* Keyed so the form starts again from what was really saved. */}
        <PlanForm
          key={`${p.plans.tier} ${p.plans.paid_until}`}
          pharmacyId={p.id}
          saved={{ tier: p.plans.tier, paidUntil: paidUntil(p.plans) }}
          today={indianDate()}
        />
      </section>

      {(tier !== 'starter' || agreed) && (
        <AgreedPrice
          key={`agreed ${JSON.stringify(agreed)}`}
          pharmacyId={p.id}
          saved={agreed}
          now={tier === 'starter' ? '' : `${TIER_LABELS[tier].name} is now ${inRupees(listed[0])} a month or ${inRupees(listed[1])} a year on the home page.`}
        />
      )}

      <OwnAddress pharmacyId={p.id} url={ownUrl(p.slug)} on={p.own_address} included={coversOwnAddress(p.plans)} live={p.page === 'live'} />

      <People pharmacyId={p.id} storeName={s.store_name} me={user.id} viewer="admin" people={people} invitations={invitations} />

      {!p.toCheck && licence}

      <TakeDown key={`taken down ${p.suspended_at}`} pharmacyId={p.id} suspended={p.suspended_at !== null} />

      <section className="mt-14">
        <h2 className="heading">History</h2>
        <p className="mt-1 text-muted">The last 10 things done at this pharmacy.</p>
        <ul className="mt-4 divide-y divide-line border-y border-line">
          {history.map((e) => (
            <li key={e.id} className="py-3 leading-snug [overflow-wrap:anywhere]">
              <p>{e.what}</p>
              <p className="text-[0.9375rem] text-muted">
                {e.who}, {formatDateIN(e.day)}
              </p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
