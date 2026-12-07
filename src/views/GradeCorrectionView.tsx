import React, { useMemo, useState } from 'react';
import { Check, History, Trash2 } from 'lucide-react';
import type {
  GradeCorrection,
  GradeRecord,
  Student,
  SubjectKey,
  Trimester,
} from '../types/education';
import { SUBJECTS, validateGradeScore } from '../utils/educationMath';
import { formatDateFr } from '../utils/dateFormat';
import { ClearHistoryButton } from '../components/ClearHistoryButton';

interface GradeCorrectionViewProps {
  students: Student[];
  grades: GradeRecord[];
  corrections: GradeCorrection[];
  onApplyCorrection: (correction: GradeCorrection) => void;
  onDeleteCorrection?: (id: string) => void;
  onClearCorrections?: () => void;
}

export const GradeCorrectionView: React.FC<GradeCorrectionViewProps> = ({
  students,
  grades,
  corrections,
  onApplyCorrection,
  onDeleteCorrection,
  onClearCorrections,
}) => {
  const [studentId, setStudentId] = useState<string>(students[0]?.id ?? '');
  const [trimestre, setTrimestre] = useState<Trimester>(1);
  const [subject, setSubject] = useState<SubjectKey>('expressionEcrite');
  const [newScoreInput, setNewScoreInput] = useState<string>('');
  const [reason, setReason] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  const currentScore = useMemo(() => {
    const rec = grades.find((g) => g.studentId === studentId && g.trimestre === trimestre);
    return rec?.scores[subject] ?? null;
  }, [grades, studentId, trimestre, subject]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number(newScoreInput);
    if (!newScoreInput.trim() || Number.isNaN(parsed) || parsed < 0 || parsed > 20) {
      setError('Veuillez saisir une note corrigée valide entre 0 et 20.');
      return;
    }
    if (!reason.trim()) {
      setError('Veuillez indiquer le motif de la correction.');
      return;
    }
    const clamped = validateGradeScore(parsed);
    if (clamped === null) return;

    setError(null);
    onApplyCorrection({
      id: `corr-${Date.now()}`,
      studentId,
      trimestre,
      subject,
      oldScore: currentScore,
      newScore: clamped,
      reason: reason.trim(),
      date: new Date().toISOString().slice(0, 10),
    });
    setNewScoreInput('');
    setReason('');
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 3000);
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              Correction et rectification de notes
            </h2>
            <p className="text-xs text-slate-500">
              Toute rectification met à jour les notes et le relevé de notes de l'élève tout en conservant un historique justifié.
            </p>
          </div>
          {savedNotice && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700">
              <Check className="h-4 w-4" />
              Note rectifiée
            </span>
          )}
        </div>

        {error && (
          <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="corr-student" className="block text-xs font-medium text-slate-700">
                Élève concerné
              </label>
              <select
                id="corr-student"
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
              >
                {students.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.nom} {st.prenoms} ({st.classe})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="corr-trim" className="block text-xs font-medium text-slate-700">
                Trimestre
              </label>
              <select
                id="corr-trim"
                value={trimestre}
                onChange={(e) => setTrimestre(Number(e.target.value) as Trimester)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
              >
                <option value={1}>Trimestre 1</option>
                <option value={2}>Trimestre 2</option>
                <option value={3}>Trimestre 3</option>
              </select>
            </div>

            <div>
              <label htmlFor="corr-subj" className="block text-xs font-medium text-slate-700">
                Discipline
              </label>
              <select
                id="corr-subj"
                value={subject}
                onChange={(e) => setSubject(e.target.value as SubjectKey)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
              >
                {SUBJECTS.map((s) => (
                  <option key={s.key} value={s.key}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 items-end">
            <div className="rounded-xl bg-slate-50 px-4 py-3 border border-slate-200">
              <p className="text-xs text-slate-500">Note actuelle enregistrée</p>
              <p className="mt-0.5 font-mono text-lg font-bold tabular-nums text-slate-900">
                {currentScore !== null ? `${currentScore.toFixed(2)} / 20` : 'Non noté'}
              </p>
            </div>

            <div>
              <label htmlFor="corr-new" className="block text-xs font-medium text-slate-700">
                Nouvelle note (/20) *
              </label>
              <input
                id="corr-new"
                type="number"
                min={0}
                max={20}
                step="0.25"
                placeholder="Ex. 15.5"
                value={newScoreInput}
                onChange={(e) => setNewScoreInput(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 px-3.5 py-2 font-mono text-sm tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="corr-reason" className="block text-xs font-medium text-slate-700">
                Motif de la rectification *
              </label>
              <input
                id="corr-reason"
                type="text"
                placeholder="Ex. Erreur de calcul sur la copie"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="min-h-[44px] rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
            >
              Appliquer la correction
            </button>
          </div>
        </form>
      </section>

      {/* Audit History */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-slate-400" />
            <h3 className="font-display text-base font-semibold text-slate-900">
              Historique des rectifications ({corrections.length})
            </h3>
          </div>
          {corrections.length > 0 && onClearCorrections && (
            <ClearHistoryButton onConfirm={onClearCorrections} />
          )}
        </div>

        {corrections.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-500">
            Aucune correction enregistrée pour le moment.
          </p>
        ) : (
          <div className="mt-3 divide-y divide-slate-100">
            {corrections.map((item) => {
              const st = students.find((s) => s.id === item.studentId);
              const subj = SUBJECTS.find((s) => s.key === item.subject);
              return (
                <div
                  key={item.id}
                  className="flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {st ? `${st.nom} ${st.prenoms}` : 'Élève'} · {subj?.shortLabel ?? item.subject} (T{item.trimestre})
                    </p>
                    <p className="mt-0.5 text-xs text-slate-600">{item.reason}</p>
                  </div>
                  <div className="flex items-center gap-3 sm:justify-end">
                    <div className="sm:text-right">
                      <p className="font-mono text-sm font-bold tabular-nums text-teal-700">
                        {item.oldScore !== null ? item.oldScore.toFixed(2) : '—'} → {item.newScore.toFixed(2)} /20
                      </p>
                      <p className="font-mono text-[11px] text-slate-400 tabular-nums">
                        {formatDateFr(item.date)}
                      </p>
                    </div>
                    {onDeleteCorrection && (
                      <button
                        type="button"
                        onClick={() => onDeleteCorrection(item.id)}
                        aria-label={`Supprimer la rectification du ${formatDateFr(item.date)}`}
                        title="Supprimer cette entrée"
                        className="no-print inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
