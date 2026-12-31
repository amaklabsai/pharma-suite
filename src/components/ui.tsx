'use client';

import React, { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { usePresence } from '@/lib/use-presence';
import { CheckCircle, WarningCircle } from '@phosphor-icons/react';

export const cx = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');

/* ---------- Form field ---------- */

interface ControlProps {
  id: string;
  'aria-invalid'?: true;
  'aria-describedby'?: string;
}

export function Field({
  label,
  hint,
  error,
  optional,
  className,
  children,
}: {
  label: React.ReactNode;
  hint?: React.ReactNode;
  error?: string;
  optional?: boolean;
  className?: string;
  children: (props: ControlProps) => React.ReactNode;
}) {
  const id = useId();
  const describedBy = [error && `${id}-error`, hint && `${id}-hint`].filter(Boolean).join(' ') || undefined;
  return (
    <div className={cx('min-w-0', className)}>
      <label htmlFor={id} className="mb-1.5 block font-medium">
        {label}
        {optional && <span className="font-normal text-muted"> (optional)</span>}
      </label>
      {children({ id, 'aria-invalid': error ? true : undefined, 'aria-describedby': describedBy })}
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
      {hint && (
        <p id={`${id}-hint`} className="mt-1.5 text-[0.9375rem] leading-snug text-muted">
          {hint}
        </p>
      )}
    </div>
  );
}

export function FieldError({ id, children }: { id?: string; children: React.ReactNode }) {
  return (
    <p id={id} className="mt-1.5 flex items-start gap-1.5 text-[0.9375rem] font-medium leading-snug text-bad">
      <WarningCircle size={18} weight="fill" aria-hidden="true" className="mt-px shrink-0" />
      <span className="min-w-0">{children}</span>
    </p>
  );
}

export function Check({
  checked,
  onChange,
  error,
  children,
  hint,
  disabled,
  className,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  error?: string;
  children: React.ReactNode;
  hint?: React.ReactNode;
  disabled?: boolean;
  className?: string;
}) {
  const id = useId();
  return (
    <div className={className}>
      <label className="flex min-h-11 items-start gap-3 py-2.5">
        <input
          type="checkbox"
          className="check"
          checked={checked}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          onChange={(e) => onChange(e.target.checked)}
        />
        <span className="min-w-0">
          {children}
          {hint && <span className="block text-[0.9375rem] leading-snug text-muted">{hint}</span>}
        </span>
      </label>
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
    </div>
  );
}

/** Moves focus to the first field with an error once React has painted it. */
export function focusFirstError() {
  requestAnimationFrame(() =>
    requestAnimationFrame(() => document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
  );
}

/* ---------- Small pieces ---------- */

export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
  className,
}: {
  label: string;
  value: T;
  options: { value: T; label: React.ReactNode }[];
  onChange: (value: T) => void;
  className?: string;
}) {
  const group = useId();
  return (
    <div role="group" aria-label={label} className={cx('scroll-x flex w-fit max-w-full rounded-control bg-tint p-1', className)}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={cx(
            'relative min-h-10 shrink-0 rounded-[9px] px-3.5 text-[0.9375rem] font-medium pointer-coarse:min-h-11',
            value === o.value ? 'text-ink' : 'text-muted hover:text-ink'
          )}
        >
          {value === o.value && (
            <motion.span
              layoutId={group}
              transition={{ type: 'spring', bounce: 0, duration: 0.3 }}
              className="absolute inset-0 rounded-[9px] bg-white shadow-[0_1px_3px_rgb(21_24_30/0.16)]"
            />
          )}
          <span className="relative whitespace-nowrap">{o.label}</span>
        </button>
      ))}
    </div>
  );
}

export type Tone = 'ok' | 'warn' | 'bad' | 'plain' | 'blue';

const DOT: Record<Tone, string> = { ok: 'bg-ok', warn: 'bg-[#d98500]', bad: 'bg-bad', plain: 'bg-edge', blue: 'bg-blue' };

export function Status({ tone, children, className }: { tone: Tone; children: React.ReactNode; className?: string }) {
  return (
    <span className={cx('inline-flex items-center gap-2 font-medium', className)}>
      <span aria-hidden="true" className={cx('size-2 shrink-0 -translate-y-[1.5px] rounded-full', DOT[tone])} />
      {children}
    </span>
  );
}

const NOTE: Record<Tone, string> = {
  ok: 'bg-ok-soft',
  warn: 'bg-warn-soft',
  bad: 'bg-bad-soft',
  plain: 'bg-tint',
  blue: 'bg-blue-soft',
};

export function Note({
  tone = 'plain',
  children,
  role,
  className,
}: {
  tone?: Tone;
  children: React.ReactNode;
  role?: 'alert' | 'status';
  className?: string;
}) {
  return (
    <div role={role} className={cx('rounded-control px-4 py-3 leading-snug [overflow-wrap:anywhere]', NOTE[tone], className)}>
      {children}
    </div>
  );
}

/** Label and value pairs; wraps to stacked rows when there is no room. */
export function Facts({ items, className }: { items: [string, React.ReactNode][]; className?: string }) {
  return (
    <dl className={cx('divide-y divide-line', className)}>
      {items
        .filter(([, v]) => v !== null && v !== undefined && v !== '' && v !== false)
        .map(([k, v]) => (
          <div key={k} className="flex flex-wrap justify-between gap-x-6 gap-y-0.5 py-3">
            <dt className="text-muted">{k}</dt>
            <dd className="min-w-0 font-medium [overflow-wrap:anywhere] sm:text-right">{v}</dd>
          </div>
        ))}
    </dl>
  );
}

export function Empty({ title, children, action }: { title: string; children?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="rounded-panel bg-tint px-6 py-12 text-center">
      <h3 className="heading">{title}</h3>
      {children && <p className="mx-auto mt-2 max-w-md text-muted">{children}</p>}
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}

/** Keeps what was typed ("", "12.") instead of snapping back to 0 mid-edit. */
export function NumberInput({
  value,
  onChange,
  ...rest
}: Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'> & {
  value: number | null;
  onChange: (value: number | null) => void;
}) {
  const [text, setText] = useState(value === null ? '' : String(value));
  return (
    <input
      {...rest}
      type="number"
      inputMode="decimal"
      min={0}
      step="any"
      className="input"
      value={text}
      onChange={(e) => {
        setText(e.target.value);
        onChange(e.target.value === '' ? null : Number(e.target.value));
      }}
    />
  );
}

/* ---------- Toast ---------- */

interface ToastMessage {
  id: number;
  text: string;
  undo?: () => void;
  failed?: boolean;
}

const ToastContext = createContext<(text: string, undo?: () => void, failed?: boolean) => void>(() => {});

export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [message, setMessage] = useState<ToastMessage | null>(null);
  const [open, setOpen] = useState(false);
  const present = usePresence(open, 300);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const show = useCallback((text: string, undo?: () => void, failed?: boolean) => {
    clearTimeout(timer.current);
    setMessage({ id: Date.now(), text, undo, failed });
    setOpen(true);
    timer.current = setTimeout(() => setOpen(false), undo || failed ? 8000 : 4000);
  }, []);

  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div role="status" className="no-print pointer-events-none fixed inset-x-4 bottom-14 z-50 flex justify-center">
        {present && message && (
          <motion.div
            key={message.id}
            initial={{ opacity: 0, y: 24 }}
            inert={!open}
            animate={open ? { opacity: 1, y: 0 } : { opacity: 0, y: 24 }}
            transition={{ type: 'spring', bounce: 0, duration: 0.35 }}
            className="pointer-events-auto flex min-h-12 max-w-full items-center gap-3 rounded-control bg-ink py-1.5 pl-4 pr-4 text-white shadow-[0_12px_32px_rgb(21_24_30/0.28)]"
          >
            {message.failed ? (
              <WarningCircle size={20} weight="fill" aria-hidden="true" className="shrink-0" />
            ) : (
              <CheckCircle size={20} weight="fill" aria-hidden="true" className="shrink-0" />
            )}
            <span className="min-w-0 [overflow-wrap:anywhere]">{message.text}</span>
            {message.undo && (
              <button
                type="button"
                className="-mr-2 min-h-10 rounded-[9px] px-3 font-semibold text-[#b9cdf7] hover:bg-white/10"
                onClick={() => {
                  message.undo?.();
                  setOpen(false);
                }}
              >
                Undo
              </button>
            )}
          </motion.div>
        )}
      </div>
    </ToastContext.Provider>
  );
}
