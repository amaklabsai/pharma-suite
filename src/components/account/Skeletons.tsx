import React from 'react';

/** Grey shapes where the content will be. Screen readers hear what is loading instead. */
export function PageSkeleton({ what = 'page' }: { what?: string }) {
  return (
    <div role="status">
      <span className="sr-only">Loading the {what}</span>
      <div className="skeleton h-9 w-56 max-w-full" />
      <div className="skeleton mt-3 h-5 w-80 max-w-full" />
      <div className="mt-9 divide-y divide-line border-y border-line">
        {['w-3/5', 'w-2/5', 'w-1/2', 'w-2/5', 'w-3/5'].map((width, i) => (
          <div key={i} className="space-y-2.5 py-5">
            <div className={`skeleton h-5 ${width}`} />
            <div className="skeleton h-4 w-4/5" />
          </div>
        ))}
      </div>
    </div>
  );
}

/** Same shape as DashboardFrame, so nothing moves when it arrives. The sample's page already has a <main> around it. */
export function DashboardSkeleton({ inMain }: { inMain?: boolean }) {
  const Content = inMain ? 'div' : 'main';
  return (
    <div className="w-full flex-1 lg:grid lg:grid-cols-[264px_minmax(0,1fr)]">
      <div aria-hidden="true" className="lg:min-h-dvh lg:bg-tint lg:px-4 lg:py-7">
        <div className="skeleton mx-5 mt-4 h-6 w-40 lg:mx-3 lg:mt-0" />
        <div className="flex gap-2 overflow-hidden px-5 py-4 lg:mt-7 lg:flex-col lg:gap-3 lg:px-3 lg:py-0">
          {Array.from({ length: 10 }, (_, i) => (
            <div key={i} className="skeleton h-8 w-28 shrink-0 lg:w-44" />
          ))}
        </div>
      </div>
      <Content id={inMain ? undefined : 'main'} className="block min-w-0 px-5 pb-28 pt-8 sm:px-8 lg:px-12 lg:pt-10">
        <div className="mx-auto max-w-[1040px]">
          <PageSkeleton what="dashboard" />
        </div>
      </Content>
    </div>
  );
}
