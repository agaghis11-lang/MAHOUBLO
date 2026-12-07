import React, { useMemo, useState } from 'react';
import { Printer } from 'lucide-react';
import type { ClassLevel, GradeRecord, Student, SubjectKey, Trimester } from '../types/education';
import {
  CLASS_LEVELS,
  SUBJECTS,
  calculateStudentAverage,
  getMention,
  rankStudents,
  validateGradeScore,
} from '../utils/educationMath';
import { downloadGradesTablePdf } from '../utils/pdfExport';

interface GradesViewProps {
  students: Student[];
  grades: GradeRecord[];
  onUpdateGrade: (
    studentId: string,
    trimestre: Trimester,
    subject: SubjectKey,
    score: number | null
  ) => void;
}

export const GradesView: React.FC<GradesViewProps> = ({ students, grades, onUpdateGrade }) => {
  const [trimestre, setTrimestre] = useState<Trimester>(1);
  const [selectedClass, setSelectedClass] = useState<'Toutes' | ClassLevel>('Toutes');

  const filteredStudents = useMemo(
    () =>
      students.filter((s) => (selectedClass === 'Toutes' ? true : s.classe === selectedClass)),
    [students, selectedClass]
  );

  const gradeMap = useMemo(() => {
    const map = new Map<string, GradeRecord>();
    for (const g of grades) {
      if (g.trimestre === trimestre) {
        map.set(g.studentId, g);
      }
    }
    return map;
  }, [grades, trimestre]);

  const studentRows = useMemo(() => {
    const withAvg = filteredStudents.map((student) => {
      const rec = gradeMap.get(student.id);
      const average = rec ? calculateStudentAverage(rec.scores) : null;
      return { student, rec, average };
    });
    const ranks = rankStudents(
      withAvg.map((row) => ({ studentId: row.student.id, average: row.average }))
    );
    return withAvg.map((row) => ({
      ...row,
      rankInfo: ranks.get(row.student.id),
      mention: getMention(row.average),
    }));
  }, [filteredStudents, gradeMap]);

  const handleScoreInput = (studentId: string, subject: SubjectKey, raw: string) => {
    if (raw.trim() === '') {
      onUpdateGrade(studentId, trimestre, subject, null);
      return;
    }
    const parsed = Number(raw);
    if (Number.isNaN(parsed)) return;
    onUpdateGrade(studentId, trimestre, subject, validateGradeScore(parsed));
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="no-print flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900">
            Relevés de notes (/20)
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Saisissez ou modifiez une note : la moyenne pondérée, le rang et les relevés de notes sont recalculés automatiquement.
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            downloadGradesTablePdf({
              trimestre,
              selectedClass,
              students: filteredStudents,
              grades,
            })
          }
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
        >
          <Printer className="h-4 w-4 text-teal-700" />
          <span>Imprimer le relevé (PDF)</span>
        </button>
      </div>

      {/* Trimester & Class Selectors */}
      <div className="no-print flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-1 rounded-xl bg-slate-200/70 p-1 self-start">
          {([1, 2, 3] as Trimester[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTrimestre(t)}
              className={`min-h-[38px] rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                trimestre === t
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Trimestre {t}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-200/70 p-1 self-start">
          {(['Toutes', ...CLASS_LEVELS] as const).map((cls) => (
            <button
              key={cls}
              type="button"
              onClick={() => setSelectedClass(cls)}
              className={`min-h-[36px] rounded-lg px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                selectedClass === cls
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {cls}
            </button>
          ))}
        </div>
      </div>

      {/* Mobile Card Entry Layout (< md) */}
      <div className="space-y-4 md:hidden">
        {studentRows.map(({ student, rec, average, rankInfo, mention }) => (
          <div key={student.id} className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
            <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <p className="font-display text-sm font-bold text-slate-900">
                  {student.nom} {student.prenoms}
                </p>
                <p className="text-xs text-slate-500">
                  Classe {student.classe} · {rankInfo ? `Rang : ${rankInfo.rankLabel}` : 'Non classé'}
                </p>
              </div>
              <div className="text-right">
                <p className="font-mono text-base font-bold tabular-nums text-slate-900">
                  {average !== null ? `${average.toFixed(2)}/20` : '—'}
                </p>
                <p
                  className={`text-xs font-semibold ${
                    mention.isPassing ? 'text-teal-700' : 'text-rose-600'
                  }`}
                >
                  {mention.label}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {SUBJECTS.map((subj) => {
                const val = rec?.scores[subj.key] ?? '';
                return (
                  <div key={subj.key}>
                    <label
                      htmlFor={`m-${student.id}-${subj.key}`}
                      className="block text-[11px] font-medium text-slate-600"
                    >
                      {subj.shortLabel} (coef {subj.coef})
                    </label>
                    <input
                      id={`m-${student.id}-${subj.key}`}
                      type="number"
                      min={0}
                      max={20}
                      step="0.25"
                      value={val === null ? '' : val}
                      onChange={(e) => handleScoreInput(student.id, subj.key, e.target.value)}
                      className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-1.5 font-mono text-sm tabular-nums text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
                    />
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Desktop / Tablet High-Density Grade Table (>= md) */}
      <div className="hidden md:block overflow-x-auto rounded-2xl border border-slate-200 bg-white">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
              <th className="px-4 py-3.5">Élève</th>
              <th className="px-3 py-3.5">Classe</th>
              {SUBJECTS.map((subj) => (
                <th key={subj.key} className="px-3 py-3.5 text-right">
                  {subj.shortLabel}
                  <span className="block text-[10px] font-normal text-slate-400">
                    Coef {subj.coef}
                  </span>
                </th>
              ))}
              <th className="px-4 py-3.5 text-right">Moyenne</th>
              <th className="px-4 py-3.5 text-right">Rang</th>
              <th className="px-4 py-3.5">Appréciation</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {studentRows.map(({ student, rec, average, rankInfo, mention }) => (
              <tr key={student.id} className="hover:bg-slate-50/70">
                <td className="px-4 py-3 font-medium text-slate-900">
                  {student.nom} {student.prenoms}
                </td>
                <td className="px-3 py-3 text-xs text-slate-600">{student.classe}</td>
                {SUBJECTS.map((subj) => {
                  const val = rec?.scores[subj.key] ?? '';
                  return (
                    <td key={subj.key} className="px-2 py-2 text-right">
                      <input
                        type="number"
                        min={0}
                        max={20}
                        step="0.25"
                        aria-label={`Note ${subj.shortLabel} pour ${student.nom} ${student.prenoms}`}
                        value={val === null ? '' : val}
                        onChange={(e) => handleScoreInput(student.id, subj.key, e.target.value)}
                        className="min-h-[40px] w-20 rounded-lg border border-slate-200 bg-slate-50/40 px-2.5 py-1 text-right font-mono text-sm tabular-nums text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
                      />
                    </td>
                  );
                })}
                <td className="px-4 py-3 text-right font-mono font-bold tabular-nums text-slate-900">
                  {average !== null ? `${average.toFixed(2)}` : '—'}
                </td>
                <td className="px-4 py-3 text-right font-mono text-xs font-semibold tabular-nums text-slate-700">
                  {rankInfo ? rankInfo.rankLabel : '—'}
                </td>
                <td
                  className={`px-4 py-3 text-xs font-semibold ${
                    mention.isPassing ? 'text-teal-700' : average === null ? 'text-slate-400' : 'text-rose-600'
                  }`}
                >
                  {mention.label}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
