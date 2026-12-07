import React, { useState } from 'react';
import { Trash2 } from 'lucide-react';

interface ClearHistoryButtonProps {
  onConfirm: () => void;
  label?: string;
}

export const ClearHistoryButton: React.FC<ClearHistoryButtonProps> = ({
  onConfirm,
  label = 'Supprimer l’historique',
}) => {
  const [confirming, setConfirming] = useState(false);

  if (confirming) {
    return (
      <div className="no-print inline-flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => {
            onConfirm();
            setConfirming(false);
          }}
          className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-rose-600 px-3 py-1 text-xs font-semibold text-white hover:bg-rose-700 whitespace-nowrap shrink-0"
        >
          Confirmer la suppression
        </button>
        <button
          type="button"
          onClick={() => setConfirming(false)}
          className="inline-flex min-h-[34px] items-center rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
        >
          Annuler
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setConfirming(true)}
      className="no-print inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50/70 px-3 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100 whitespace-nowrap shrink-0"
    >
      <Trash2 className="h-3.5 w-3.5" />
      <span>{label}</span>
    </button>
  );
};
