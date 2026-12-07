import React, { useMemo, useState } from 'react';
import { Check, Printer } from 'lucide-react';
import type {
  BulletinNote,
  GradeRecord,
  SchoolInfo,
  Student,
  Trimester,
} from '../types/education';
import {
  SUBJECTS,
  calculateStudentAverage,
  getMention,
  rankStudents,
} from '../utils/educationMath';
import { downloadReportCardPdf } from '../utils/pdfExport';

interface ReportCardsViewProps {
  school: SchoolInfo;
  anneeScolaire: string;
  students: Student[];
  grades: GradeRecord[];
  bulletins: BulletinNote[];
  onSaveBulletin: (note: BulletinNote) => void;
}

export const ReportCardsView: React.FC<ReportCardsViewProps> = ({
  school,
  anneeScolaire,
  students,
  grades,
  bulletins,
  onSaveBulletin,
}) => {
  const [trimestre, setTrimestre] = useState<Trimester>(1);
  const [selectedStudentId, setSelectedStudentId] = useState<string>(students[0]?.id ?? '');
  const [savedNotice, setSavedNotice] = useState(false);

  const selectedStudent = useMemo(
    () => students.find((s) => s.id === selectedStudentId) ?? students[0] ?? null,
    [students, selectedStudentId]
  );

  const classPeers = useMemo(
    () => (selectedStudent ? students.filter((s) => s.classe === selectedStudent.classe) : []),
    [students, selectedStudent]
  );

  const gradeMap = useMemo(() => {
    const map = new Map<string, GradeRecord>();
    for (const g of grades) {
      if (g.trimestre === trimestre) map.set(g.studentId, g);
    }
    return map;
  }, [grades, trimestre]);

  const classRanks = useMemo(() => {
    const entries = classPeers.map((peer) => {
      const rec = gradeMap.get(peer.id);
      return {
        studentId: peer.id,
        average: rec ? calculateStudentAverage(rec.scores) : null,
      };
    });
    return rankStudents(entries);
  }, [classPeers, gradeMap]);

  const currentRecord = selectedStudent ? gradeMap.get(selectedStudent.id) : undefined;
  const average = currentRecord ? calculateStudentAverage(currentRecord.scores) : null;
  const mention = getMention(average);
  const rankInfo = selectedStudent ? classRanks.get(selectedStudent.id) : undefined;

  const existingBulletin = useMemo(
    () =>
      bulletins.find(
        (b) => b.studentId === selectedStudent?.id && b.trimestre === trimestre
      ),
    [bulletins, selectedStudent, trimestre]
  );

  const [draftAppreciation, setDraftAppreciation] = useState<string | null>(null);
  const [draftAssiduite, setDraftAssiduite] = useState<BulletinNote['assiduite'] | null>(null);
  const [draftDecision, setDraftDecision] = useState<string | null>(null);

  // Sync draft state when student or trimestre changes
  const activeAppreciation =
    draftAppreciation !== null
      ? draftAppreciation
      : (existingBulletin?.appreciation ?? mention.decisionSuggestion);
  const activeAssiduite =
    draftAssiduite !== null ? draftAssiduite : (existingBulletin?.assiduite ?? 'Excellente');
  const activeDecision =
    draftDecision !== null
      ? draftDecision
      : (existingBulletin?.decision ?? mention.decisionSuggestion);

  const handleSelectStudent = (id: string) => {
    setSelectedStudentId(id);
    setDraftAppreciation(null);
    setDraftAssiduite(null);
    setDraftDecision(null);
  };

  const handleSaveConseil = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent) return;
    onSaveBulletin({
      studentId: selectedStudent.id,
      trimestre,
      appreciation: activeAppreciation,
      assiduite: activeAssiduite,
      decision: activeDecision,
    });
    setDraftAppreciation(null);
    setDraftAssiduite(null);
    setDraftDecision(null);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2500);
  };

  return (
    <div className="space-y-6">
      {/* Selection Bar */}
      <div className="no-print flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <label htmlFor="bul-eleve" className="block text-xs font-medium text-slate-600">
              Élève sélectionné
            </label>
            <select
              id="bul-eleve"
              value={selectedStudent?.id ?? ''}
              onChange={(e) => handleSelectStudent(e.target.value)}
              className="mt-1 min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-900"
            >
              {students.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.nom} {st.prenoms} ({st.classe})
                </option>
              ))}
            </select>
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-600">Période</span>
            <div className="mt-1 flex items-center gap-1 rounded-xl bg-slate-100 p-1">
              {([1, 2, 3] as Trimester[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    setTrimestre(t);
                    setDraftAppreciation(null);
                    setDraftAssiduite(null);
                    setDraftDecision(null);
                  }}
                  className={`min-h-[36px] rounded-lg px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    trimestre === t ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  T{t}
                </button>
              ))}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() =>
            downloadReportCardPdf({
              school,
              anneeScolaire,
              trimestre,
              student: selectedStudent,
              gradeRecord: currentRecord,
              bulletin: {
                studentId: selectedStudent?.id ?? '',
                trimestre,
                appreciation: activeAppreciation,
                assiduite: activeAssiduite,
                decision: activeDecision,
              },
              rankLabel: rankInfo?.rankLabel ?? '—',
              totalRanked: rankInfo?.totalRanked ?? 0,
            })
          }
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 whitespace-nowrap shrink-0"
        >
          <Printer className="h-4 w-4" />
          <span>Imprimer le relevé de notes (PDF)</span>
        </button>
      </div>

      {/* Printable Official Report Card */}
      {selectedStudent && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-8 space-y-6">
          <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-xs font-semibold text-teal-800">{school.circonscription}</p>
              <h2 className="mt-0.5 font-display text-xl font-bold text-slate-900">{school.nom}</h2>
              <p className="text-xs text-slate-500">
                {school.commune} · Année scolaire {anneeScolaire}
              </p>
            </div>
            <div className="sm:text-right">
              <p className="font-display text-base font-bold text-slate-900">
                RELEVÉ DE NOTES — TRIMESTRE {trimestre}
              </p>
              <p className="mt-0.5 text-xs text-slate-600">
                {selectedStudent.nom} {selectedStudent.prenoms} · Classe {selectedStudent.classe}
              </p>
              <p className="font-mono text-xs text-slate-500 tabular-nums">
                Matricule : {selectedStudent.matricule}
              </p>
            </div>
          </div>

          {/* Subjects Table */}
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-2.5 pr-4">Matière</th>
                  <th className="px-3 py-2.5 text-right">Coef</th>
                  <th className="px-3 py-2.5 text-right">Note / 20</th>
                  <th className="px-3 py-2.5 text-right">Points pondérés</th>
                  <th className="pl-4 py-2.5">Observation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {SUBJECTS.map((subj) => {
                  const score = currentRecord?.scores[subj.key] ?? null;
                  const weighted = score !== null ? score * subj.coef : null;
                  const subjMention = getMention(score);
                  return (
                    <tr key={subj.key}>
                      <td className="py-3 pr-4 font-medium text-slate-900">{subj.label}</td>
                      <td className="px-3 py-3 text-right font-mono tabular-nums text-slate-600">
                        {subj.coef}
                      </td>
                      <td className="px-3 py-3 text-right font-mono font-semibold tabular-nums text-slate-900">
                        {score !== null ? score.toFixed(2) : '—'}
                      </td>
                      <td className="px-3 py-3 text-right font-mono tabular-nums text-slate-700">
                        {weighted !== null ? weighted.toFixed(2) : '—'}
                      </td>
                      <td
                        className={`pl-4 py-3 text-xs font-medium ${
                          score === null
                            ? 'text-slate-400'
                            : subjMention.isPassing
                              ? 'text-teal-700'
                              : 'text-rose-600'
                        }`}
                      >
                        {subjMention.label}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Summary Strip */}
          <div className="grid grid-cols-1 gap-4 rounded-xl bg-slate-50 p-4 sm:grid-cols-3">
            <div>
              <p className="text-xs text-slate-500">Moyenne générale</p>
              <p className="mt-0.5 font-display text-2xl font-bold tabular-nums text-slate-900">
                {average !== null ? `${average.toFixed(2)} / 20` : 'En attente'}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Rang dans la classe ({selectedStudent.classe})</p>
              <p className="mt-0.5 font-display text-2xl font-bold tabular-nums text-slate-900">
                {rankInfo ? `${rankInfo.rankLabel} / ${rankInfo.totalRanked}` : '—'}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Mention obtenue</p>
              <p
                className={`mt-0.5 font-display text-xl font-bold ${
                  mention.isPassing ? 'text-teal-700' : average === null ? 'text-slate-500' : 'text-rose-600'
                }`}
              >
                {mention.label}
              </p>
            </div>
          </div>

          {/* Council Appreciation Form */}
          <form onSubmit={handleSaveConseil} className="space-y-4 border-t border-slate-200 pt-5">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-semibold text-slate-900">
                Appréciation et décision du conseil des maîtres
              </h3>
              {savedNotice && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700">
                  <Check className="h-4 w-4" />
                  Enregistré
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="bul-assiduite" className="block text-xs font-medium text-slate-700">
                  Assiduité
                </label>
                <select
                  id="bul-assiduite"
                  value={activeAssiduite}
                  onChange={(e) => {
                    setDraftAssiduite(e.target.value as BulletinNote['assiduite']);
                    onSaveBulletin({
                      studentId: selectedStudent.id,
                      trimestre,
                      appreciation: activeAppreciation,
                      assiduite: e.target.value as BulletinNote['assiduite'],
                      decision: activeDecision,
                    });
                  }}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                >
                  <option value="Excellente">Excellente</option>
                  <option value="Régulière">Régulière</option>
                  <option value="Irrégulière">Irrégulière</option>
                </select>
              </div>

              <div>
                <label htmlFor="bul-decision" className="block text-xs font-medium text-slate-700">
                  Décision
                </label>
                <input
                  id="bul-decision"
                  type="text"
                  value={activeDecision}
                  onChange={(e) => setDraftDecision(e.target.value)}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="bul-app" className="block text-xs font-medium text-slate-700">
                  Observation du titulaire de classe
                </label>
                <textarea
                  id="bul-app"
                  rows={2}
                  value={activeAppreciation}
                  onChange={(e) => setDraftAppreciation(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="no-print flex justify-end">
              <button
                type="submit"
                className="min-h-[44px] rounded-xl bg-teal-700 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-800"
              >
                Enregistrer l'appréciation
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
