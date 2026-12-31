'use client';

import React from 'react';
import Link from 'next/link';
import { sectionHref, type SectionKey } from './sections';

type Props = Omit<React.ComponentProps<'a'>, 'href' | 'ref'> & { to: SectionKey; home?: string };

/** The sample listens for the "#" part changing, which only a plain link does. */
export function SectionLink({ to, home, ...rest }: Props) {
  const href = sectionHref(to, home);
  return home === undefined ? <a href={href} {...rest} /> : <Link href={href} {...rest} />;
}
