import React, { useState } from 'react';
import { Eye, Pencil, Plus, Trash2, UserCheck, Users } from 'lucide-react';
import type { ClassLevel, SchoolActivityEvent, SchoolTeacher } from '../types/education';
import { CLASS_LEVELS } from '../utils/educationMath';
import { computeTeacherActivityStats, createEmptyTeacherWorkspace } from '../utils/teacherWorkspace';
import { extractRegistrationCode } from '../utils/authLogic';
import { formatDateFr } from '../utils/dateFormat';
import { ClearHistoryButton } from '../components/ClearHistoryButton';

interface TeachersViewProps {
  schoolName: string;
  communeName: string;
  teachers: SchoolTeacher[];
  activityLog?: SchoolActivityEvent[];
  onAddTeacher?: (teacher: SchoolTeacher) => void;
  onUpdateTeacher?: (teacher: SchoolTeacher) => void;
  onUpdateTeacherStatus?: (id: string, statut: SchoolTeacher['statut']) => void;
  onDeleteTeacher?: (id: string) => void;
  onInspectTeacher?: (teacherId: string) => void;
  onClearSchoolData?: () => void;
  onDeleteActivityLogEntry?: (id: string) => void;
  onClearActivityLog?: () => void;
}

export const TeachersView: React.FC<TeachersViewProps> = ({
  schoolName,
  communeName,
  teachers = [],
  activityLog = [],
  onAddTeacher,
  onUpdateTeacher,
  onUpdateTeacherStatus,
  onDeleteTeacher,
  onInspectTeacher,
  onDeleteActivityLogEntry,
  onClearActivityLog,
}) => {
  const [showForm, setShowForm] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState<SchoolTeacher | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [nom, setNom] = useState('');
  const [prenoms, setPrenoms] = useState('');
  const [sexe, setSexe] = useState<'F' | 'M'>('M');
  const [matricule, setMatricule] = useState('');
  const [telephone, setTelephone] = useState('');
  const [email, setEmail] = useState('');
  const [classeTenue, setClasseTenue] = useState<ClassLevel>('CM2');
  const [grade, setGrade] = useState('Instituteur (CAP)');
  const [statut, setStatut] = useState<SchoolTeacher['statut']>('En poste');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const resetForm = () => {
    setEditingTeacher(null);
    setNom('');
    setPrenoms('');
    setSexe('M');
    setMatricule('');
    setTelephone('');
    setEmail('');
    setClasseTenue('CM2');
    setGrade('Instituteur (CAP)');
    setStatut('En poste');
    setErrorMsg(null);
  };

  const openCreateForm = () => {
    resetForm();
    setShowForm(true);
  };

  const openEditForm = (teacher: SchoolTeacher) => {
    setEditingTeacher(teacher);
    setNom(teacher.nom);
    setPrenoms(teacher.prenoms);
    setSexe(teacher.sexe);
    setMatricule(teacher.matricule);
    setTelephone(teacher.telephone);
    setEmail(teacher.email || '');
    setClasseTenue(teacher.classeTenue);
    setGrade(teacher.grade);
    setStatut(teacher.statut);
    setErrorMsg(null);
    setShowForm(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nom.trim() || !prenoms.trim() || !matricule.trim() || !telephone.trim()) {
      setErrorMsg('Le nom, les prénoms, le matricule et le téléphone sont obligatoires.');
      return;
    }
    if (!extractRegistrationCode(matricule)) {
      setErrorMsg('Le matricule doit comporter au moins 4 chiffres (les 4 derniers servent de code d’accès).');
      return;
    }
    setErrorMsg(null);

    if (editingTeacher) {
      if (!onUpdateTeacher) return;
      onUpdateTeacher({
        ...editingTeacher,
        nom: nom.trim().toUpperCase(),
        prenoms: prenoms.trim(),
        sexe,
        matricule: matricule.trim().toUpperCase(),
        telephone: telephone.trim(),
        email: email.trim(),
        classeTenue,
        grade: grade.trim() || 'Instituteur',
        statut,
      });
      resetForm();
      setShowForm(false);
      return;
    }

    if (!onAddTeacher) return;
    const id = `ens-${Date.now()}`;
    const teacher: SchoolTeacher = {
      id,
      nom: nom.trim().toUpperCase(),
      prenoms: prenoms.trim(),
      sexe,
      matricule: matricule.trim().toUpperCase(),
      telephone: telephone.trim(),
      email: email.trim(),
      classeTenue,
      grade: grade.trim() || 'Instituteur',
      statut,
      dateAffectation: new Date().toISOString().slice(0, 10),
      workspace: createEmptyTeacherWorkspace(
        { id, classeTenue, grade: grade.trim() || 'Instituteur' },
        schoolName,
        communeName
      ),
    };
    onAddTeacher(teacher);
    resetForm();
    setShowForm(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="font-display text-lg font-bold text-slate-900">
            Compte du Personnel ({teachers.length})
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Ajoutez, modifiez ou supprimez les comptes enseignants de {schoolName || 'l’établissement'} et consultez leurs espaces.
          </p>
        </div>

        {onAddTeacher && (
          <button
            type="button"
            onClick={() => (showForm ? (resetForm(), setShowForm(false)) : openCreateForm())}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            <span>{showForm ? 'Fermer' : 'Ajouter un enseignant'}</span>
          </button>
        )}
      </div>

      {/* Create / Edit Teacher Form */}
      {showForm && (
        <form onSubmit={handleSubmit} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5 space-y-4">
          <h4 className="font-display text-sm font-bold text-slate-900">
            {editingTeacher
              ? `Modifier le personnel : ${editingTeacher.nom} ${editingTeacher.prenoms}`
              : 'Nouveau compte enseignant'}
          </h4>

          {errorMsg && (
            <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-800">
              {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label htmlFor="t-nom" className="block text-xs font-medium text-slate-700">Nom *</label>
              <input
                id="t-nom"
                type="text"
                value={nom}
                onChange={(e) => setNom(e.target.value)}
                placeholder="Ex. KOUKPEMEDJI"
                className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="t-prenoms" className="block text-xs font-medium text-slate-700">Prénoms *</label>
              <input
                id="t-prenoms"
                type="text"
                value={prenoms}
                onChange={(e) => setPrenoms(e.target.value)}
                placeholder="Ex. Félix"
                className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="t-sexe" className="block text-xs font-medium text-slate-700">Sexe</label>
              <select
                id="t-sexe"
                value={sexe}
                onChange={(e) => setSexe(e.target.value as 'F' | 'M')}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
              >
                <option value="M">Masculin</option>
                <option value="F">Féminin</option>
              </select>
            </div>
            <div>
              <label htmlFor="t-mat" className="block text-xs font-medium text-slate-700">Matricule * (4 derniers chiffres = code)</label>
              <input
                id="t-mat"
                type="text"
                value={matricule}
                onChange={(e) => setMatricule(e.target.value)}
                placeholder="INST-2026-1142"
                className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-sm"
              />
            </div>
            <div>
              <label htmlFor="t-tel" className="block text-xs font-medium text-slate-700">Téléphone *</label>
              <input
                id="t-tel"
                type="text"
                value={telephone}
                onChange={(e) => setTelephone(e.target.value)}
                placeholder="+229 01 97 00 00 00"
                className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-sm"
              />
            </div>
            <div>
              <label htmlFor="t-email" className="block text-xs font-medium text-slate-700">E-mail</label>
              <input
                id="t-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="enseignant@educ.bj"
                className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="t-cls" className="block text-xs font-medium text-slate-700">Classe tenue</label>
              <select
                id="t-cls"
                value={classeTenue}
                onChange={(e) => setClasseTenue(e.target.value as ClassLevel)}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
              >
                {CLASS_LEVELS.map((cls) => (
                  <option key={cls} value={cls}>{cls}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="t-grade" className="block text-xs font-medium text-slate-700">Grade</label>
              <input
                id="t-grade"
                type="text"
                value={grade}
                onChange={(e) => setGrade(e.target.value)}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="t-statut" className="block text-xs font-medium text-slate-700">Statut</label>
              <select
                id="t-statut"
                value={statut}
                onChange={(e) => setStatut(e.target.value as SchoolTeacher['statut'])}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
              >
                <option value="En poste">En poste</option>
                <option value="En congé">En congé</option>
                <option value="En formation">En formation</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                resetForm();
                setShowForm(false);
              }}
              className="min-h-[40px] rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="min-h-[40px] rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800"
            >
              {editingTeacher ? 'Enregistrer les modifications' : 'Créer le compte enseignant'}
            </button>
          </div>
        </form>
      )}

      {/* Teachers List */}
      {teachers.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center space-y-2">
          <Users className="mx-auto h-10 w-10 text-slate-300" />
          <p className="text-sm font-medium text-slate-600">Aucun compte personnel enregistré.</p>
          <p className="text-xs text-slate-400">
            Ajoutez vos enseignants pour suivre leurs présences, leurs fiches pédagogiques et leur code d’accès.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {teachers.map((teacher) => {
            const stats = computeTeacherActivityStats(teacher);
            return (
              <article key={teacher.id} className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h4 className="font-display text-base font-bold text-slate-900 truncate">
                      {teacher.nom} {teacher.prenoms}
                    </h4>
                    <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                      Classe {teacher.classeTenue} · {teacher.grade} · Matricule {teacher.matricule}
                    </p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {onUpdateTeacher && (
                      <button
                        type="button"
                        onClick={() => openEditForm(teacher)}
                        aria-label={`Modifier ${teacher.nom} ${teacher.prenoms}`}
                        title="Modifier ce personnel"
                        className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 hover:text-teal-700"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                    )}

                    {onDeleteTeacher && (
                      confirmDeleteId === teacher.id ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteTeacher(teacher.id);
                              setConfirmDeleteId(null);
                            }}
                            className="min-h-[32px] rounded-lg bg-rose-600 px-2 py-1 text-[11px] font-semibold text-white hover:bg-rose-700"
                          >
                            Confirmer
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="min-h-[32px] rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-600"
                          >
                            Annuler
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(teacher.id)}
                          aria-label={`Supprimer ${teacher.nom} ${teacher.prenoms}`}
                          title="Supprimer ce personnel"
                          className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-xl text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 tabular-nums">
                  <span>Tél : <strong className="font-mono">{teacher.telephone}</strong></span>
                  <span>Code accès : <strong className="font-mono text-teal-800">{stats.accessCode || '—'}</strong></span>
                  <span>{stats.studentsCount} élève(s) · {stats.lessonPlansCount} fiche(s)</span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                  {onUpdateTeacherStatus ? (
                    <select
                      aria-label={`Statut de ${teacher.nom} ${teacher.prenoms}`}
                      value={teacher.statut}
                      onChange={(e) => onUpdateTeacherStatus(teacher.id, e.target.value as SchoolTeacher['statut'])}
                      className="min-h-[36px] rounded-xl border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-800"
                    >
                      <option value="En poste">En poste</option>
                      <option value="En congé">En congé</option>
                      <option value="En formation">En formation</option>
                    </select>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700">
                      <UserCheck className="h-3.5 w-3.5" />
                      {teacher.statut}
                    </span>
                  )}

                  {onInspectTeacher && (
                    <button
                      type="button"
                      onClick={() => onInspectTeacher(teacher.id)}
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <Eye className="h-3.5 w-3.5 text-teal-700" />
                      <span>Ouvrir son espace</span>
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Activity Log */}
      {activityLog.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
            <h4 className="font-display text-sm font-bold text-slate-900">
              Historique d'activité de l'équipe ({activityLog.length})
            </h4>
            {onClearActivityLog && (
              <ClearHistoryButton onConfirm={onClearActivityLog} />
            )}
          </div>
          <div className="divide-y divide-slate-100">
            {activityLog.slice(0, 10).map((ev) => (
              <div key={ev.id} className="flex flex-col gap-2 py-2.5 text-xs sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <span className="font-semibold text-slate-900">{ev.teacherName}</span>
                  <span className="text-slate-400"> · {ev.module} · </span>
                  <span className="text-slate-600">{ev.summary}</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                    {formatDateFr(ev.timestamp)} · {ev.timestamp.slice(11, 16)}
                  </span>
                  {onDeleteActivityLogEntry && (
                    <button
                      type="button"
                      onClick={() => onDeleteActivityLogEntry(ev.id)}
                      aria-label={`Supprimer l'activité de ${ev.teacherName}`}
                      title="Supprimer cette entrée"
                      className="no-print inline-flex h-7 w-7 items-center justify-center rounded-lg text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
