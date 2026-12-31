'use client';

import React, { useEffect } from 'react';
import { cx } from '@/components/ui';
import { SectionLink } from './SectionLink';
import { okToLeave, type Section, type SectionKey } from './sections';

interface Props {
  name: string;
  /** Said under the name, for example that the page is live. */
  status?: React.ReactNode;
  sections: Section[];
  current?: SectionKey;
  /** How many records are waiting in a section. */
  waiting: Partial<Record<SectionKey, number>>;
  /** The dashboard address of a real pharmacy. The sample has none. */
  home?: string;
  /** Who is signed in, and the ways out. */
  account: React.ReactNode;
  children: React.ReactNode;
}

/** The menu around every section: beside it on wide screens, a bar above it on phones. */
export function DashboardFrame({ name, status, sections, current, waiting, home, account, children }: Props) {
  useEffect(() => {
    document.querySelector('[data-active-tab="true"]')?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'instant' });
  }, [current]);

  const Content = home === undefined ? 'div' : 'main';
  return (
    <div className="w-full flex-1 lg:grid lg:grid-cols-[264px_minmax(0,1fr)] print:block">
      <div className="bar no-print max-lg:sticky max-lg:top-0 max-lg:z-30 lg:min-h-dvh lg:bg-tint lg:backdrop-filter-none lg:after:hidden">
        <div className="lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:overflow-y-auto lg:px-4 lg:py-7">
          <div className="flex items-baseline justify-between gap-x-4 px-5 pt-4 lg:block lg:px-3 lg:pt-0">
            <p className="min-w-0 truncate text-[1.1875rem] font-bold tracking-[-0.015em]">{name}</p>
            {status && <div className="shrink-0 text-[0.9375rem] lg:mt-0.5">{status}</div>}
          </div>
          <nav aria-label="Dashboard" className="scroll-x px-3 py-2 lg:mt-5 lg:shrink-0 lg:px-0 lg:py-0">
            <ul className="flex gap-1 lg:flex-col">
              {sections.map(({ key, label, icon: Glyph }) => {
                const on = key === current;
                const count = waiting[key] ?? 0;
                return (
                  <li key={key} data-active-tab={on}>
                    <SectionLink
                      to={key}
                      home={home}
                      aria-current={on ? 'page' : undefined}
                      // A real pharmacy's dashboard asks for every link on the page, not only these.
                      onClick={(e) => home === undefined && !on && !okToLeave() && e.preventDefault()}
                      className={cx(
                        'flex min-h-11 items-center gap-3 whitespace-nowrap rounded-[11px] px-3 pt-[3px] font-medium transition-colors',
                        on ? 'bg-ink text-white' : 'text-ink hover:bg-ink/6'
                      )}
                    >
                      <Glyph size={20} weight={on ? 'fill' : 'regular'} aria-hidden="true" className="shrink-0" />
                      {label}
                      {count > 0 && (
                        <span className={cx('ml-auto min-w-6 rounded-full px-1.5 text-center text-sm font-semibold leading-6', on ? 'bg-white/20' : 'bg-blue text-white')}>
                          {count}
                          <span className="sr-only"> waiting</span>
                        </span>
                      )}
                    </SectionLink>
                  </li>
                );
              })}
            </ul>
          </nav>
          <div className="mt-auto hidden px-3 pt-8 lg:block">{account}</div>
        </div>
      </div>

      <Content id={home === undefined ? undefined : 'main'} className="block min-w-0 px-5 pb-28 pt-8 sm:px-8 lg:px-12 lg:pt-10 print:p-0">
        <div className="mx-auto max-w-[1040px]">{children}</div>
        <div className="no-print mx-auto mt-16 max-w-[1040px] rounded-panel bg-tint p-5 lg:hidden">{account}</div>
      </Content>
    </div>
  );
}
