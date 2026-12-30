'use client';

import React from 'react';
import Link from 'next/link';
import { useApp } from './AppProvider';

/** A link inside one pharmacy's site: `/medicines` opens that pharmacy's medicines. */
export function StoreLink({ href, ...rest }: Omit<React.ComponentProps<typeof Link>, 'href'> & { href: string }) {
  const { path } = useApp();
  return <Link href={path(href)} {...rest} />;
}
