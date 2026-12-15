'use client';

import React, { useEffect, useId, useState } from 'react';
import { canConfirmDelete, DELETE_CONFIRMATION } from '@/lib/exportData';

interface DeleteAccountDialogProps {
  onClose: () => void;
  onExportJson: () => void;
  onExportCsv: () => void;
  onConfirmDelete: () => void;
}

export default function DeleteAccountDialog({
  onClose,
  onExportJson,
  onExportCsv,
  onConfirmDelete,
}: DeleteAccountDialogProps) {
  const titleId = useId();
  const [typed, setTyped] = useState('');
  const ready = canConfirmDelete(typed);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- listener is for this open dialog only
  }, []);

  return (
    <div className="fixed inset-0 z-[260] flex items-end sm:items-center justify-center p-4">
      <div className="absolute inset-0 bg-overlay backdrop-blur-sm" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative w-full max-w-sm bg-surface rounded-[2rem] border border-line shadow-2xl p-6 max-h-[90vh] overflow-y-auto"
      >
        <h2 id={titleId} className="text-lg font-extrabold text-ink">Delete account data</h2>
        <p className="mt-2 text-sm font-medium text-muted leading-relaxed">
          This removes the library, reading logs, quizzes, adaptations, memory photos, and family profile stored for this login. It does not delete the login itself. This is not log out, and it cannot be undone.
        </p>

        <div className="mt-5 p-4 bg-canvas rounded-2xl border border-line">
          <p className="text-xs font-extrabold uppercase tracking-widest text-faint">Export my data</p>
          <p className="mt-1 text-sm font-medium text-muted">Take a copy of your books and reading logs before you delete anything.</p>
          <div className="mt-3 flex gap-2">
            <button type="button" onClick={onExportJson} className="flex-1 py-3 rounded-xl bg-surface border border-line-strong text-ink text-sm font-bold">
              Export JSON
            </button>
            <button type="button" onClick={onExportCsv} className="flex-1 py-3 rounded-xl bg-surface border border-line-strong text-ink text-sm font-bold">
              Export CSV
            </button>
          </div>
        </div>

        <label className="block mt-5 text-xs font-bold uppercase tracking-widest text-faint" htmlFor="delete-confirm">
          Type {DELETE_CONFIRMATION} to confirm
        </label>
        <input
          id="delete-confirm"
          value={typed}
          onChange={(event) => setTyped(event.target.value)}
          autoComplete="off"
          className="mt-2 w-full bg-canvas border border-line-strong rounded-2xl py-3 px-4 text-ink font-bold tracking-widest focus:outline-none focus:ring-2 focus:ring-danger"
        />
        <div className="mt-5 flex gap-2">
          <button type="button" onClick={onClose} className="flex-1 py-3 rounded-2xl bg-sunken text-ink font-bold">
            Cancel
          </button>
          <button
            type="button"
            disabled={!ready}
            onClick={onConfirmDelete}
            className="flex-1 py-3 rounded-2xl bg-danger-solid text-on-solid font-bold disabled:opacity-40"
          >
            Delete account data
          </button>
        </div>
      </div>
    </div>
  );
}
