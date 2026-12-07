import React, { useMemo, useState } from 'react';
import { AlertCircle, Check, Download, Printer, Trash2 } from 'lucide-react';
import type {
  AttendanceStatus,
  DailyStaffAttendanceRecord,
  EducatorIdentity,
  SchoolInfo,
  SchoolTeacher,
  StaffAttendanceEntry,
} from '../types/education';
import { computeStaffAttendanceSummary } from '../utils/staffAttendance';
import { downloadStaffAttendancePdf } from '../utils/pdfExport';
import { FrenchDateInput } from '../components/FrenchDateInput';
import { ClearHistoryButton } from '../components/ClearHistoryButton';
import { formatDateFr } from '../utils/dateFormat';

interface AttendanceViewProps {
  school: SchoolInfo;
  identity: EducatorIdentity;
  teachers: SchoolTeacher[];
  staffAttendanceRecords: DailyStaffAttendanceRecord[];
  onSaveStaffAttendance?: (record: DailyStaffAttendanceRecord) => void;
  onDeleteStaffAttendanceRecord?: (id: string) => void;
  onClearStaffAttendanceRecords?: () => void;
  loggedTeacherId?: string | null;
  onReportStaffAttendanceDispute?: (date: string, message: string) => void;
}

export const AttendanceView: React.FC<AttendanceViewProps> = ({
  school,
  teachers = [],
  staffAttendanceRecords = [],
  onSaveStaffAttendance,
  onDeleteStaffAttendanceRecord,
  onClearStaffAttendanceRecords,
  loggedTeacherId = null,
  onReportStaffAttendanceDispute,
}) => {
  const today = new Date().toISOString().slice(0, 10);
  const [selectedDate, setSelectedDate] = useState(today);
  const [pdfMode, setPdfMode] = useState<'day' | 'week'>('day');
  const [savedNotice, setSavedNotice] = useState(false);
  const [disputeMsg, setDisputeMsg] = useState('');
  const [disputeSent, setDisputeSent] = useState(false);

  const existingRecord = useMemo(
    () => staffAttendanceRecords.find((r) => r.date === selectedDate),
    [staffAttendanceRecords, selectedDate]
  );

  const [draftEntries, setDraftEntries] = useState<Record<string, StaffAttendanceEntry>>({});

  const entriesForDate = useMemo<StaffAttendanceEntry[]>(() => {
    return teachers.map((t) => {
      const draft = draftEntries[`${selectedDate}:${t.id}`];
      if (draft) return draft;
      const saved = existingRecord?.entries.find((e) => e.teacherId === t.id);
      if (saved) return saved;
      return {
        teacherId: t.id,
        status: 'Présent',
        morningTime: '07:45',
        eveningTime: '15:00',
        note: '',
      };
    });
  }, [teachers, draftEntries, selectedDate, existingRecord]);

  const summary = useMemo(
    () => computeStaffAttendanceSummary(teachers, entriesForDate),
    [teachers, entriesForDate]
  );

  const updateTeacherEntry = (
    teacherId: string,
    patch: Partial<StaffAttendanceEntry>
  ) => {
    const current =
      entriesForDate.find((e) => e.teacherId === teacherId) ?? {
        teacherId,
        status: 'Présent' as AttendanceStatus,
        morningTime: '07:45',
        eveningTime: '15:00',
        note: '',
      };
    setDraftEntries((prev) => ({
      ...prev,
      [`${selectedDate}:${teacherId}`]: { ...current, ...patch },
    }));
  };

  const handleSave = () => {
    if (!onSaveStaffAttendance) return;
    onSaveStaffAttendance({
      id: existingRecord?.id ?? `sa-${selectedDate}`,
      date: selectedDate,
      entries: entriesForDate,
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2500);
  };

  const handleExportPdf = () => {
    downloadStaffAttendancePdf({
      mode: pdfMode,
      selectedDate,
      school,
      teachers,
      records: staffAttendanceRecords,
    });
  };

  const handleSendDispute = (e: React.FormEvent) => {
    e.preventDefault();
    if (!disputeMsg.trim() || !onReportStaffAttendanceDispute) return;
    onReportStaffAttendanceDispute(selectedDate, disputeMsg.trim());
    setDisputeMsg('');
    setDisputeSent(true);
    window.setTimeout(() => setDisputeSent(false), 3000);
  };

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="font-display text-lg font-bold text-slate-900">
            Registre de présence du personnel
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Pointage journalier des arrivées et départs des enseignants de {school.nom || 'l’établissement'}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <FrenchDateInput
            ariaLabel="Date du registre de présence"
            value={selectedDate}
            onChange={setSelectedDate}
            wrapperClassName="relative flex w-[150px] items-center"
            className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800"
          />

          <select
            aria-label="Période d'export PDF"
            value={pdfMode}
            onChange={(e) => setPdfMode(e.target.value as 'day' | 'week')}
            className="min-h-[40px] rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700"
          >
            <option value="day">PDF du jour</option>
            <option value="week">PDF de la semaine</option>
          </select>

          <button
            type="button"
            onClick={handleExportPdf}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <Download className="h-4 w-4 text-teal-700" />
            <span>Exporter PDF</span>
          </button>

          <button
            type="button"
            onClick={handleExportPdf}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <Printer className="h-4 w-4 text-teal-700" />
            <span>Imprimer (PDF)</span>
          </button>
        </div>
      </div>

      {/* Summary Metrics */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
          <p className="text-[11px] font-medium text-slate-500">Effectif personnel</p>
          <p className="mt-1 font-display text-xl font-bold tabular-nums text-slate-900">
            {summary.total}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
          <p className="text-[11px] font-medium text-slate-500">Présents</p>
          <p className="mt-1 font-display text-xl font-bold tabular-nums text-teal-700">
            {summary.presentCount}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
          <p className="text-[11px] font-medium text-slate-500">Retards / Absents</p>
          <p className="mt-1 font-display text-xl font-bold tabular-nums text-slate-900">
            {summary.lateCount} / {summary.absentCount}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
          <p className="text-[11px] font-medium text-slate-500">Taux de présence</p>
          <p className="mt-1 font-display text-xl font-bold tabular-nums text-teal-700">
            {summary.attendanceRate}%
          </p>
        </div>
      </div>

      {/* Attendance Table */}
      {teachers.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-8 text-center text-xs text-slate-500">
          Aucun enseignant enregistré. Ajoutez d’abord des membres dans « 05. Compte du Personnel ».
        </div>
      ) : (
        <div className="space-y-4">
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <th className="p-3 font-semibold">Enseignant</th>
                  <th className="p-3 font-semibold">Classe</th>
                  <th className="p-3 font-semibold">Statut</th>
                  <th className="p-3 font-semibold">Arrivée</th>
                  <th className="p-3 font-semibold">Départ</th>
                  <th className="p-3 font-semibold">Observation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {teachers.map((teacher) => {
                  const entry = entriesForDate.find((e) => e.teacherId === teacher.id)!;
                  const readOnly = Boolean(loggedTeacherId);
                  return (
                    <tr key={teacher.id} className="hover:bg-slate-50/60">
                      <td className="p-3 font-semibold text-slate-900">
                        {teacher.nom} {teacher.prenoms}
                        <span className="block font-mono text-[11px] font-normal text-slate-500">
                          {teacher.matricule}
                        </span>
                      </td>
                      <td className="p-3 text-slate-700">{teacher.classeTenue}</td>
                      <td className="p-3">
                        <select
                          aria-label={`Statut de présence de ${teacher.nom}`}
                          disabled={readOnly}
                          value={entry.status}
                          onChange={(e) =>
                            updateTeacherEntry(teacher.id, {
                              status: e.target.value as AttendanceStatus,
                            })
                          }
                          className="min-h-[36px] rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium"
                        >
                          <option value="Présent">Présent</option>
                          <option value="Retard">Retard</option>
                          <option value="Absent">Absent</option>
                        </select>
                      </td>
                      <td className="p-3">
                        <input
                          type="time"
                          disabled={readOnly}
                          aria-label={`Heure d'arrivée de ${teacher.nom}`}
                          value={entry.morningTime}
                          onChange={(e) =>
                            updateTeacherEntry(teacher.id, { morningTime: e.target.value })
                          }
                          className="min-h-[36px] rounded-lg border border-slate-200 bg-white px-2 py-1 font-mono text-xs"
                        />
                      </td>
                      <td className="p-3">
                        <input
                          type="time"
                          disabled={readOnly}
                          aria-label={`Heure de départ de ${teacher.nom}`}
                          value={entry.eveningTime}
                          onChange={(e) =>
                            updateTeacherEntry(teacher.id, { eveningTime: e.target.value })
                          }
                          className="min-h-[36px] rounded-lg border border-slate-200 bg-white px-2 py-1 font-mono text-xs"
                        />
                      </td>
                      <td className="p-3">
                        <input
                          type="text"
                          disabled={readOnly}
                          placeholder="Observation..."
                          value={entry.note}
                          onChange={(e) =>
                            updateTeacherEntry(teacher.id, { note: e.target.value })
                          }
                          className="min-h-[36px] w-full min-w-[140px] rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {!loggedTeacherId && onSaveStaffAttendance && (
            <div className="no-print flex items-center justify-end gap-3">
              {savedNotice && (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700">
                  <Check className="h-4 w-4" />
                  Feuille de présence enregistrée
                </span>
              )}
              <button
                type="button"
                onClick={handleSave}
                className="min-h-[44px] rounded-xl bg-teal-700 px-5 py-2.5 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap shrink-0"
              >
                Enregistrer le pointage du {formatDateFr(selectedDate)}
              </button>
            </div>
          )}

          {loggedTeacherId && onReportStaffAttendanceDispute && (
            <form onSubmit={handleSendDispute} className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
                <AlertCircle className="h-4 w-4 text-amber-600" />
                <span>Signaler une observation ou rectification au Directeur</span>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  value={disputeMsg}
                  onChange={(e) => setDisputeMsg(e.target.value)}
                  placeholder="Ex. Arrivé à 07h40, erreur d'horaire..."
                  className="min-h-[40px] flex-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs"
                />
                <button
                  type="submit"
                  className="min-h-[40px] rounded-xl bg-slate-900 px-4 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  Envoyer
                </button>
              </div>
              {disputeSent && (
                <p className="text-xs font-semibold text-teal-700">Message transmis au Directeur.</p>
              )}
            </form>
          )}
        </div>
      )}

      {staffAttendanceRecords.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
            <h4 className="font-display text-sm font-bold text-slate-900">
              Historique des feuilles de présence ({staffAttendanceRecords.length})
            </h4>
            {!loggedTeacherId && onClearStaffAttendanceRecords && (
              <ClearHistoryButton onConfirm={onClearStaffAttendanceRecords} />
            )}
          </div>
          <div className="divide-y divide-slate-100">
            {staffAttendanceRecords.map((rec) => {
              const pCount = rec.entries.filter((e) => e.status === 'Présent').length;
              const lCount = rec.entries.filter((e) => e.status === 'Retard').length;
              const aCount = rec.entries.filter((e) => e.status === 'Absent').length;
              return (
                <div
                  key={rec.id}
                  className="flex w-full items-center justify-between gap-2 py-2 px-1 rounded-lg hover:bg-slate-50"
                >
                  <button
                    type="button"
                    onClick={() => setSelectedDate(rec.date)}
                    className="flex flex-1 flex-wrap items-center justify-between gap-2 py-1 text-left text-xs"
                  >
                    <span className="font-semibold text-slate-900">
                      {formatDateFr(rec.date)}
                    </span>
                    <span className="font-mono tabular-nums text-slate-600">
                      <span className="text-teal-800 font-semibold">{pCount} présent(s)</span>
                      {' · '}
                      <span className="text-amber-700">{lCount} retard(s)</span>
                      {' · '}
                      <span className="text-rose-700">{aCount} absent(s)</span>
                    </span>
                  </button>
                  {!loggedTeacherId && onDeleteStaffAttendanceRecord && (
                    <button
                      type="button"
                      onClick={() => onDeleteStaffAttendanceRecord(rec.id)}
                      aria-label={`Supprimer la présence du personnel du ${formatDateFr(rec.date)}`}
                      title="Supprimer cette feuille de présence"
                      className="no-print inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
