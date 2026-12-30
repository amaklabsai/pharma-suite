'use client';

import React from 'react';
import { MotionConfig as FramerMotionConfig } from 'framer-motion';

/** Turns movement into plain fades for people who ask their device for less motion. */
export function MotionConfig({ children }: { children: React.ReactNode }) {
  return <FramerMotionConfig reducedMotion="user">{children}</FramerMotionConfig>;
}
