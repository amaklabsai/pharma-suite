import { useState } from 'react';
import { focusFirstError, useToast } from '@/components/ui';

/** Saves what changed. Resolves to a message when it could not be saved, or null when it was. */
export type SaveDetails<T> = (changes: Partial<T>) => Promise<string | null>;

const tidy = <V,>(value: V): V => (typeof value === 'string' ? (value.trim() as V) : value);

/** Typing, checking and saving for the store and pharmacist forms. */
export function useDetailsForm<T extends object>(saved: T, onSave: SaveDetails<T>) {
  const toast = useToast();
  const [base, setBase] = useState(saved);
  const [values, setValues] = useState(saved);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  const keys = Object.keys(values) as (keyof T)[];

  return {
    values,
    errors,
    setErrors,
    bar: {
      dirty: keys.some((k) => values[k] !== base[k]),
      busy,
      problem,
      onDiscard: () => {
        setValues(base);
        setErrors({});
        setProblem('');
      },
    },
    update: (patch: Partial<T>) => {
      setValues((prev) => ({ ...prev, ...patch }));
      setErrors((prev) => Object.fromEntries(Object.entries(prev).filter(([k]) => !(k in patch))));
      setProblem('');
    },
    save: async (found: Record<string, string> = {}) => {
      setErrors(found);
      if (Object.keys(found).length > 0) return focusFirstError();
      if (busy) return;
      const next = Object.fromEntries(keys.map((k) => [k, tidy(values[k])])) as T;
      // Only what changed is sent, so two people editing different fields don't undo each other.
      const changes = Object.fromEntries(keys.filter((k) => next[k] !== base[k]).map((k) => [k, next[k]])) as Partial<T>;
      if (Object.keys(changes).length > 0) {
        setBusy(true);
        setProblem('');
        const message = await onSave(changes);
        setBusy(false);
        if (message) return setProblem(message);
        toast('Saved');
      }
      setBase(next);
      // Keep anything typed while it was saving.
      setValues((prev) => Object.fromEntries(keys.map((k) => [k, prev[k] === values[k] ? next[k] : prev[k]])) as T);
    },
  };
}
