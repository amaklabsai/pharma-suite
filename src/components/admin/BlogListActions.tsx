'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { deleteBlogPostAction, togglePublishBlogPostAction } from '@/app/admin/blog/actions';
import { useToast } from '@/components/ui';

export function BlogListActions({
  slug,
  title,
  status,
}: {
  slug: string;
  title: string;
  status: 'draft' | 'published';
}) {
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState<'toggle' | 'delete' | null>(null);
  const [error, setError] = useState('');

  const handleToggle = async () => {
    const nextStatus = status === 'published' ? 'draft' : 'published';
    setBusy('toggle');
    setError('');
    try {
      const res = await togglePublishBlogPostAction(slug, nextStatus);
      if (!res.ok) {
        setError(res.error || 'Could not update post status.');
        return;
      }
      toast(nextStatus === 'published' ? 'Post published' : 'Post moved to draft');
      router.refresh();
    } catch {
      setError('Could not update post status. Please try again.');
    } finally {
      setBusy(null);
    }
  };

  const handleDelete = async () => {
    const confirmed = window.confirm(
      `Delete "${title}" from the CMS? If it overrides a built-in guide, the built-in guide will show again.`
    );
    if (!confirmed) return;
    setBusy('delete');
    setError('');
    try {
      const res = await deleteBlogPostAction(slug);
      if (!res.ok) {
        setError(res.error || 'Could not delete post.');
        return;
      }
      toast('Post deleted');
      router.refresh();
    } catch {
      setError('Could not delete post. Please try again.');
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="flex flex-col items-start gap-1.5 sm:items-end">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          className="btn btn-soft btn-sm"
          disabled={busy !== null}
          aria-busy={busy === 'toggle'}
          onClick={() => void handleToggle()}
        >
          {status === 'published' ? 'Unpublish' : 'Publish'}
        </button>
        <button
          type="button"
          className="btn btn-danger btn-sm"
          disabled={busy !== null}
          aria-busy={busy === 'delete'}
          onClick={() => void handleDelete()}
        >
          Delete
        </button>
      </div>
      {error && (
        <p role="alert" className="text-[0.875rem] font-medium text-bad">
          {error}
        </p>
      )}
    </div>
  );
}
