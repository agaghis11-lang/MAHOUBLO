import React, { useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  Building2,
  Check,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  MessageCircle,
  Pencil,
  Plus,
  RefreshCw,
  School,
  Trash2,
  Users,
} from 'lucide-react';
import type {
  ClassLevel,
  NavSectionId,
  SchoolActivityEvent,
  SchoolInfo,
  SchoolWorkspaceBundle,
} from '../types/education';
import { CLASS_LEVELS } from '../utils/educationMath';
import {
  generateEightCharPassword,
  generateSchoolIdentifier,
  isValidEightCharPassword,
} from '../utils/authLogic';
import { SCHOOL_BANNER } from '../data/seedData';
import { formatDateFr } from '../utils/dateFormat';
import { ClearHistoryButton } from '../components/ClearHistoryButton';

interface SchoolsAdminViewProps {
  schools: SchoolInfo[];
  schoolWorkspaces: Record<string, SchoolWorkspaceBundle>;
  selectedSchoolId: string | null;
  globalActivityLog: SchoolActivityEvent[];
  onSelectSchool: (schoolId: string, navigateTo?: NavSectionId) => void;
  onCreateSchool: (school: SchoolInfo) => void;
  onUpdateSchool: (school: SchoolInfo) => void;
  onDeleteSchool: (schoolId: string) => void;
  onDeleteGlobalActivity?: (eventId: string) => void;
  onClearGlobalActivity?: () => void;
}

export const SchoolsAdminView: React.FC<SchoolsAdminViewProps> = ({
  schools,
  schoolWorkspaces,
  selectedSchoolId,
  globalActivityLog,
  onSelectSchool,
  onCreateSchool,
  onUpdateSchool,
  onDeleteSchool,
  onDeleteGlobalActivity,
  onClearGlobalActivity,
}) => {
  const [formMode, setFormMode] = useState<'closed' | 'create' | 'edit'>('closed');
  const [editingSchoolId, setEditingSchoolId] = useState<string | null>(null);

  const [nom, setNom] = useState('');
  const [codeEtablissement, setCodeEtablissement] = useState('');
  const [circonscription, setCirconscription] = useState('');
  const [departement, setDepartement] = useState('Atlantique');
  const [commune, setCommune] = useState('');
  const [arrondissement, setArrondissement] = useState('');
  const [village, setVillage] = useState('');
  const [directeur, setDirecteur] = useState('');
  const [telephone, setTelephone] = useState('');
  const [devise, setDevise] = useState('Travail · Discipline · Réussite');
  const [classes, setClasses] = useState<ClassLevel[]>([...CLASS_LEVELS]);
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const [visiblePasswords, setVisiblePasswords] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [activitySchoolFilter, setActivitySchoolFilter] = useState<string>('ALL');

  const selectedSchool = useMemo(
    () => schools.find((s) => s.id === selectedSchoolId) ?? schools[0] ?? null,
    [schools, selectedSchoolId]
  );

  const openCreateForm = () => {
    const existingIds = schools.map((s) => s.loginIdentifier);
    setEditingSchoolId(null);
    setNom('');
    setCodeEtablissement(`EPP-${String(schools.length + 1).padStart(3, '0')}`);
    setCirconscription('');
    setDepartement('Atlantique');
    setCommune('');
    setArrondissement('');
    setVillage('');
    setDirecteur('');
    setTelephone('');
    setDevise('Travail · Discipline · Réussite');
    setClasses([...CLASS_LEVELS]);
    setLoginIdentifier(generateSchoolIdentifier('Ecole', existingIds));
    setLoginPassword(generateEightCharPassword());
    setFormError(null);
    setFormMode('create');
  };

  const openEditForm = (sch: SchoolInfo) => {
    setEditingSchoolId(sch.id);
    setNom(sch.nom);
    setCodeEtablissement(sch.codeEtablissement);
    setCirconscription(sch.circonscription);
    setDepartement(sch.departement);
    setCommune(sch.commune);
    setArrondissement(sch.arrondissement);
    setVillage(sch.village);
    setDirecteur(sch.directeur);
    setTelephone(sch.telephone);
    setDevise(sch.devise);
    setClasses(sch.classes.length > 0 ? [...sch.classes] : [...CLASS_LEVELS]);
    setLoginIdentifier(sch.loginIdentifier);
    setLoginPassword(sch.loginPassword);
    setFormError(null);
    setFormMode('edit');
  };

  const toggleClass = (cls: ClassLevel) => {
    setClasses((prev) =>
      prev.includes(cls) ? prev.filter((c) => c !== cls) : [...prev, cls]
    );
  };

  const handleRegenerateIdentifier = () => {
    const existingIds = schools
      .filter((s) => s.id !== editingSchoolId)
      .map((s) => s.loginIdentifier);
    setLoginIdentifier(generateSchoolIdentifier(nom || 'Ecole', existingIds));
  };

  const handleRegeneratePassword = () => {
    setLoginPassword(generateEightCharPassword());
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nom.trim() || !directeur.trim()) {
      setFormError("Le nom de l'école et le nom du directeur sont obligatoires.");
      return;
    }
    const cleanId = loginIdentifier.trim();
    const cleanPwd = loginPassword.trim();
    if (!cleanId) {
      setFormError("L'identifiant de connexion de l'école est obligatoire.");
      return;
    }
    const duplicate = schools.some(
      (s) =>
        s.id !== editingSchoolId &&
        s.loginIdentifier.trim().toLowerCase() === cleanId.toLowerCase()
    );
    if (duplicate) {
      setFormError('Cet identifiant est déjà attribué à une autre école.');
      return;
    }
    if (!isValidEightCharPassword(cleanPwd)) {
      setFormError(
        'Le mot de passe doit contenir exactement 8 caractères mélangés (majuscules, minuscules et chiffres/symboles).'
      );
      return;
    }
    if (classes.length === 0) {
      setFormError('Sélectionnez au moins une classe.');
      return;
    }

    const schoolPayload: SchoolInfo = {
      id: editingSchoolId || `sch_${Date.now()}`,
      nom: nom.trim(),
      codeEtablissement: codeEtablissement.trim() || `EPP-${Date.now().toString().slice(-4)}`,
      circonscription: circonscription.trim() || `CS ${commune.trim() || departement.trim()}`,
      departement: departement.trim(),
      commune: commune.trim(),
      arrondissement: arrondissement.trim(),
      village: village.trim(),
      directeur: directeur.trim(),
      devise: devise.trim() || 'Travail · Discipline · Réussite',
      telephone: telephone.trim(),
      classes: [...classes],
      bannerUrl: SCHOOL_BANNER,
      loginIdentifier: cleanId,
      loginPassword: cleanPwd,
    };

    if (formMode === 'create') {
      onCreateSchool(schoolPayload);
    } else if (formMode === 'edit') {
      onUpdateSchool(schoolPayload);
    }

    setFormMode('closed');
    setEditingSchoolId(null);
    setFormError(null);
  };

  const handleCopyCredentials = async (sch: SchoolInfo) => {
    const text = `MahoubloEduc — Accès ${sch.nom}\nIdentifiant : ${sch.loginIdentifier}\nMot de passe : ${sch.loginPassword}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(sch.id);
      window.setTimeout(() => setCopiedId((curr) => (curr === sch.id ? null : curr)), 2000);
    } catch {
      // Clipboard may be restricted in headless contexts
    }
  };

  const buildWhatsAppShareUrl = (sch: SchoolInfo) => {
    const phoneDigits = sch.telephone.replace(/\D/g, '');
    const msg = encodeURIComponent(
      `Bonjour ${sch.directeur},\nVoici vos coordonnées officielles MahoubloEduc pour ${sch.nom} :\n- Identifiant : ${sch.loginIdentifier}\n- Mot de passe : ${sch.loginPassword}`
    );
    return phoneDigits.length >= 8
      ? `https://wa.me/${phoneDigits}?text=${msg}`
      : `https://wa.me/?text=${msg}`;
  };

  const filteredActivities = useMemo(() => {
    if (activitySchoolFilter === 'ALL') return globalActivityLog;
    return globalActivityLog.filter((ev) => ev.schoolId === activitySchoolFilter);
  }, [globalActivityLog, activitySchoolFilter]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900">
            Écoles — Pilotage Central ({schools.length})
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Créez, modifiez, supprimez et sélectionnez une école pour afficher ses données dans Rapport, Scolarité et Personnel.
          </p>
        </div>

        <button
          type="button"
          onClick={formMode === 'closed' ? openCreateForm : () => setFormMode('closed')}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>{formMode === 'closed' ? 'Créer une nouvelle école' : 'Fermer le formulaire'}</span>
        </button>
      </div>

      {/* Currently Selected School Active Banner */}
      {selectedSchool && (
        <section className="rounded-2xl border border-teal-200 bg-teal-50/60 p-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-700 text-white">
              <Building2 className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-teal-800">
                École actuellement sélectionnée
              </p>
              <h3 className="font-display text-base font-bold text-slate-900 truncate">
                {selectedSchool.nom} ({selectedSchool.codeEtablissement})
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                Directeur : <strong>{selectedSchool.directeur}</strong> · Identifiant :{' '}
                <span className="font-mono font-semibold text-teal-900">
                  {selectedSchool.loginIdentifier}
                </span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onSelectSchool(selectedSchool.id, 'rapportsActivites')}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-teal-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-teal-900 hover:bg-teal-100/60"
            >
              <span>Rapport</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onSelectSchool(selectedSchool.id, 'scolarite')}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-teal-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-teal-900 hover:bg-teal-100/60"
            >
              <span>Scolarité</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onSelectSchool(selectedSchool.id, 'personnel')}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-800"
            >
              <span>Personnel</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </section>
      )}

      {/* Create / Edit School Form */}
      {formMode !== 'closed' && (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5 shadow-xs"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="font-display text-base font-bold text-slate-900">
              {formMode === 'create'
                ? 'Nouvelle école & Génération des coordonnées Directeur'
                : `Modifier l'école : ${nom}`}
            </h3>
          </div>

          {formError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800"
            >
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label htmlFor="sch-nom" className="block text-xs font-medium text-slate-700">
                Nom de l'école *
              </label>
              <input
                id="sch-nom"
                type="text"
                value={nom}
                onChange={(e) => setNom(e.target.value)}
                placeholder="Ex. EPP Godomey Centre"
                className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="sch-code" className="block text-xs font-medium text-slate-700">
                Code établissement
              </label>
              <input
                id="sch-code"
                type="text"
                value={codeEtablissement}
                onChange={(e) => setCodeEtablissement(e.target.value)}
                placeholder="Ex. EPP-GOD-02"
                className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-sm"
              />
            </div>

            <div>
              <label htmlFor="sch-directeur" className="block text-xs font-medium text-slate-700">
                Nom & Prénoms du Directeur *
              </label>
              <input
                id="sch-directeur"
                type="text"
                value={directeur}
                onChange={(e) => setDirecteur(e.target.value)}
                placeholder="Ex. AGBESSI Mahoublo"
                className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="sch-tel" className="block text-xs font-medium text-slate-700">
                Téléphone du Directeur
              </label>
              <input
                id="sch-tel"
                type="text"
                value={telephone}
                onChange={(e) => setTelephone(e.target.value)}
                placeholder="+229 97 00 00 00"
                className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-sm"
              />
            </div>

            <div>
              <label htmlFor="sch-dept" className="block text-xs font-medium text-slate-700">
                Département
              </label>
              <input
                id="sch-dept"
                type="text"
                value={departement}
                onChange={(e) => setDepartement(e.target.value)}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="sch-commune" className="block text-xs font-medium text-slate-700">
                Commune
              </label>
              <input
                id="sch-commune"
                type="text"
                value={commune}
                onChange={(e) => setCommune(e.target.value)}
                placeholder="Ex. Abomey-Calavi"
                className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="sch-arr" className="block text-xs font-medium text-slate-700">
                Arrondissement
              </label>
              <input
                id="sch-arr"
                type="text"
                value={arrondissement}
                onChange={(e) => setArrondissement(e.target.value)}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="sch-village" className="block text-xs font-medium text-slate-700">
                Village / Quartier
              </label>
              <input
                id="sch-village"
                type="text"
                value={village}
                onChange={(e) => setVillage(e.target.value)}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="sch-cs" className="block text-xs font-medium text-slate-700">
                Circonscription scolaire
              </label>
              <input
                id="sch-cs"
                type="text"
                value={circonscription}
                onChange={(e) => setCirconscription(e.target.value)}
                placeholder="Ex. CS Abomey-Calavi"
                className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>

          {/* Credentials Generation Box */}
          <div className="rounded-xl border border-teal-200 bg-teal-50/50 p-4 space-y-3">
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-teal-700" />
              <h4 className="font-display text-sm font-bold text-slate-900">
                Coordonnées de connexion du Directeur (générées par l'administrateur)
              </h4>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="sch-login-id" className="block text-xs font-medium text-slate-700">
                  Identifiant de l'école *
                </label>
                <div className="mt-1 flex gap-2">
                  <input
                    id="sch-login-id"
                    type="text"
                    value={loginIdentifier}
                    onChange={(e) => setLoginIdentifier(e.target.value)}
                    className="min-h-[42px] flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-sm"
                  />
                  <button
                    type="button"
                    onClick={handleRegenerateIdentifier}
                    title="Générer un nouvel identifiant"
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>Générer</span>
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="sch-login-pwd" className="block text-xs font-medium text-slate-700">
                  Mot de passe (mélange de 8 caractères) *
                </label>
                <div className="mt-1 flex gap-2">
                  <input
                    id="sch-login-pwd"
                    type="text"
                    maxLength={8}
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    className="min-h-[42px] flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-sm tracking-wider"
                  />
                  <button
                    type="button"
                    onClick={handleRegeneratePassword}
                    title="Générer un mot de passe mélangé de 8 caractères"
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>Générer 8 car.</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Classes */}
          <div>
            <span className="block text-xs font-medium text-slate-700 mb-2">
              Classes disponibles dans l'école
            </span>
            <div className="flex flex-wrap gap-2">
              {CLASS_LEVELS.map((cls) => {
                const active = classes.includes(cls);
                return (
                  <button
                    key={cls}
                    type="button"
                    onClick={() => toggleClass(cls)}
                    className={`min-h-[36px] rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      active
                        ? 'border-teal-700 bg-teal-700 text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {cls}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => {
                setFormMode('closed');
                setEditingSchoolId(null);
              }}
              className="min-h-[42px] rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="min-h-[42px] rounded-xl bg-teal-700 px-5 py-2 text-xs font-semibold text-white hover:bg-teal-800"
            >
              {formMode === 'create' ? "Créer l'école" : 'Enregistrer les modifications'}
            </button>
          </div>
        </form>
      )}

      {/* Schools Grid */}
      {schools.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center space-y-3">
          <School className="mx-auto h-10 w-10 text-slate-300" />
          <p className="text-sm font-semibold text-slate-700">Aucune école enregistrée</p>
          <p className="text-xs text-slate-500">
            Créez votre première école pour générer ses accès et suivre ses activités.
          </p>
          <button
            type="button"
            onClick={openCreateForm}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800"
          >
            <Plus className="h-4 w-4" />
            <span>Créer une école</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {schools.map((sch) => {
            const ws = schoolWorkspaces[sch.id];
            const studentsCount = ws?.students.length ?? 0;
            const teachersCount = ws?.teachers.length ?? 0;
            const isSelected = selectedSchool?.id === sch.id;
            const isPwdVisible = Boolean(visiblePasswords[sch.id]);

            return (
              <article
                key={sch.id}
                className={`rounded-2xl border bg-white p-5 space-y-4 transition-shadow ${
                  isSelected
                    ? 'border-teal-600 ring-2 ring-teal-600/15 shadow-sm'
                    : 'border-slate-200 hover:shadow-xs'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-base font-bold text-slate-900 truncate">
                        {sch.nom}
                      </h3>
                      {isSelected && (
                        <span className="text-[11px] font-bold uppercase tracking-wide text-teal-700">
                          · Active
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {sch.codeEtablissement} · {sch.commune || sch.departement}
                    </p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditForm(sch)}
                      aria-label={`Modifier ${sch.nom}`}
                      title="Modifier les données de l'école"
                      className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 hover:text-teal-700"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    {confirmDeleteId === sch.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteSchool(sch.id);
                            setConfirmDeleteId(null);
                          }}
                          className="min-h-[32px] rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-rose-700"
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
                        onClick={() => setConfirmDeleteId(sch.id)}
                        aria-label={`Supprimer ${sch.nom}`}
                        title="Supprimer cette école"
                        className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-xl text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Stats & Director */}
                <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-700">
                  <div className="truncate">
                    <span className="text-slate-400">Directeur : </span>
                    <strong className="text-slate-900">{sch.directeur}</strong>
                  </div>
                  <div className="flex items-center justify-end gap-3 font-mono tabular-nums">
                    <span>{studentsCount} élève(s)</span>
                    <span className="text-slate-300">·</span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3.5 w-3.5 text-teal-700" />
                      {teachersCount}
                    </span>
                  </div>
                </div>

                {/* Credentials Display */}
                <div className="rounded-xl border border-slate-200/90 bg-slate-50/70 p-3 space-y-2 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-slate-500">
                      Identifiant :{' '}
                      <strong className="font-mono text-slate-900">{sch.loginIdentifier}</strong>
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className="text-slate-500">Mot de passe :</span>
                      <strong className="font-mono text-teal-800">
                        {isPwdVisible ? sch.loginPassword : '••••••••'}
                      </strong>
                      <button
                        type="button"
                        onClick={() =>
                          setVisiblePasswords((prev) => ({
                            ...prev,
                            [sch.id]: !prev[sch.id],
                          }))
                        }
                        aria-label={
                          isPwdVisible
                            ? `Masquer le mot de passe de ${sch.nom}`
                            : `Afficher le mot de passe de ${sch.nom}`
                        }
                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 hover:bg-white hover:text-slate-800"
                      >
                        {isPwdVisible ? (
                          <EyeOff className="h-3.5 w-3.5" />
                        ) : (
                          <Eye className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handleCopyCredentials(sch)}
                      className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      {copiedId === sch.id ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-700" />
                          <span>Copié</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>Copier les accès</span>
                        </>
                      )}
                    </button>

                    <a
                      href={buildWhatsAppShareUrl(sch)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      <span>Envoyer au directeur</span>
                    </a>
                  </div>
                </div>

                {/* Select Action */}
                <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    onClick={() => onSelectSchool(sch.id)}
                    className={`min-h-[40px] flex-1 rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
                      isSelected
                        ? 'bg-teal-50 text-teal-800 border border-teal-200'
                        : 'bg-teal-700 text-white hover:bg-teal-800'
                    }`}
                  >
                    {isSelected ? 'École sélectionnée (afficher ses données)' : 'Sélectionner cette école'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectSchool(sch.id, 'scolarite')}
                    className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                  >
                    <span>Scolarité</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Centralized Activity Monitoring from Decentralized Accounts */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
              <Activity className="h-4.5 w-4.5" />
            </div>
            <div>
              <h3 className="font-display text-base font-bold text-slate-900">
                Suivi centralisé des activités décentralisées ({filteredActivities.length})
              </h3>
              <p className="text-xs text-slate-500">
                Toutes les opérations effectuées dans chaque école remontent automatiquement ici.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filtrer les activités par école"
              value={activitySchoolFilter}
              onChange={(e) => setActivitySchoolFilter(e.target.value)}
              className="min-h-[38px] rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800"
            >
              <option value="ALL">Toutes les écoles</option>
              {schools.map((sch) => (
                <option key={sch.id} value={sch.id}>
                  {sch.nom}
                </option>
              ))}
            </select>

            {onClearGlobalActivity && filteredActivities.length > 0 && (
              <ClearHistoryButton onConfirm={onClearGlobalActivity} />
            )}
          </div>
        </div>

        {filteredActivities.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-500">
            Aucune activité enregistrée pour le moment. Les saisies effectuées sur les comptes décentralisés apparaîtront ici.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredActivities.slice(0, 30).map((ev) => (
              <div
                key={ev.id}
                className="flex flex-col gap-2 py-3 text-xs sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {ev.schoolName && (
                      <span className="font-semibold text-teal-800">{ev.schoolName} ·</span>
                    )}
                    <span className="font-semibold text-slate-900">{ev.teacherName}</span>
                    <span className="text-slate-400">· {ev.module}</span>
                  </div>
                  <p className="text-slate-600">{ev.summary}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                    {formatDateFr(ev.timestamp)} · {ev.timestamp.slice(11, 16)}
                  </span>
                  {onDeleteGlobalActivity && (
                    <button
                      type="button"
                      onClick={() => onDeleteGlobalActivity(ev.id)}
                      aria-label={`Supprimer l'événement de ${ev.teacherName}`}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
