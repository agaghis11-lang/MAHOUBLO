import React, { useEffect, useRef, useState } from 'react';
import { Check, Download, KeyRound, RotateCcw, ShieldCheck, Upload } from 'lucide-react';
import type { AdminCredentials, AppDatabase, ClassLevel, EducatorIdentity } from '../types/education';
import { CLASS_LEVELS } from '../utils/educationMath';
import { ResilientImage } from '../components/ResilientImage';

interface IdentityViewProps {
  identity: EducatorIdentity;
  onSaveIdentity: (identity: EducatorIdentity) => void;
  onExportBackup: () => void;
  onImportBackup: (imported: AppDatabase) => void;
  onResetDemo: () => void;
  lockRole?: boolean;
  isSuperAdmin?: boolean;
  adminCredentials?: AdminCredentials;
  onSaveAdminCredentials?: (creds: AdminCredentials) => void;
}

export const IdentityView: React.FC<IdentityViewProps> = ({
  identity,
  onSaveIdentity,
  onExportBackup,
  onImportBackup,
  onResetDemo,
  lockRole = false,
  isSuperAdmin = false,
  adminCredentials,
  onSaveAdminCredentials,
}) => {
  const [form, setForm] = useState<EducatorIdentity>(identity);
  const [adminId, setAdminId] = useState(adminCredentials?.identifier ?? '');
  const [adminPwd, setAdminPwd] = useState(adminCredentials?.password ?? '');
  const [credError, setCredError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [backupError, setBackupError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setForm(identity);
  }, [identity]);

  useEffect(() => {
    if (adminCredentials) {
      setAdminId(adminCredentials.identifier);
      setAdminPwd(adminCredentials.password);
    }
  }, [adminCredentials]);

  const handleField = <K extends keyof EducatorIdentity>(key: K, value: EducatorIdentity[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const toggleClass = (cls: ClassLevel) => {
    setForm((prev) => {
      const exists = prev.classesAssignees.includes(cls);
      const next = exists
        ? prev.classesAssignees.filter((c) => c !== cls)
        : [...prev.classesAssignees, cls];
      return { ...prev, classesAssignees: next };
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSuperAdmin && onSaveAdminCredentials) {
      if (!adminId.trim() || adminPwd.trim().length < 6) {
        setCredError(
          "L'identifiant administrateur est obligatoire et le mot de passe doit comporter au moins 6 caractères."
        );
        return;
      }
      setCredError(null);
      onSaveAdminCredentials({
        identifier: adminId.trim(),
        password: adminPwd.trim(),
      });
    }

    onSaveIdentity({
      ...form,
      nom: form.nom.trim().toUpperCase(),
      prenoms: form.prenoms.trim(),
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2500);
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as AppDatabase;
        if (!parsed || !parsed.identity || !parsed.school) {
          setBackupError('Le fichier sélectionné n’est pas une sauvegarde MahoubloEduc valide.');
          return;
        }
        setBackupError(null);
        onImportBackup(parsed);
      } catch {
        setBackupError('Impossible de lire ce fichier JSON.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6">
      {/* Header Card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <ResilientImage
              src={form.photoUrl}
              alt={`${form.prenoms} ${form.nom}`.trim() || 'Profil'}
              fallbackLabel={`${form.prenoms} ${form.nom}`.trim() || 'ME'}
              className="h-16 w-16 shrink-0 rounded-2xl object-cover border border-slate-200"
            />
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Mon compte — {form.prenoms} {form.nom || 'Utilisateur'}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                {isSuperAdmin
                  ? `Administrateur Central · ${form.anneeScolaire}`
                  : `${form.roleFonction} · ${form.ecoleService || 'École assignée'} · Année ${form.anneeScolaire}`}
              </p>
            </div>
          </div>

          {savedNotice && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700">
              <Check className="h-4 w-4" />
              Informations personnelles enregistrées
            </span>
          )}
        </div>
      </section>

      {/* Personal Profile Form (Only Own Information) */}
      <form onSubmit={handleSubmit} className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="font-display text-base font-bold text-slate-900">
              Mes informations personnelles
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              {isSuperAdmin
                ? 'Vos coordonnées personnelles d’administrateur et vos identifiants d’accès à la plateforme centrale.'
                : 'Vos informations personnelles uniquement. La configuration de votre établissement est gérée par l’administrateur.'}
            </p>
          </div>
          {isSuperAdmin && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700">
              <ShieldCheck className="h-4 w-4" />
              Administrateur
            </span>
          )}
        </div>

        {credError && (
          <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
            {credError}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label htmlFor="id-nom" className="block text-xs font-medium text-slate-700">
              Nom de famille
            </label>
            <input
              id="id-nom"
              type="text"
              value={form.nom}
              onChange={(e) => handleField('nom', e.target.value)}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="id-prenoms" className="block text-xs font-medium text-slate-700">
              Prénoms
            </label>
            <input
              id="id-prenoms"
              type="text"
              value={form.prenoms}
              onChange={(e) => handleField('prenoms', e.target.value)}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="id-sexe" className="block text-xs font-medium text-slate-700">
              Sexe
            </label>
            <select
              id="id-sexe"
              value={form.sexe}
              onChange={(e) => handleField('sexe', e.target.value as 'F' | 'M')}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm"
            >
              <option value="M">Masculin</option>
              <option value="F">Féminin</option>
            </select>
          </div>

          <div>
            <label htmlFor="id-matricule" className="block text-xs font-medium text-slate-700">
              Matricule / Code personnel
            </label>
            <input
              id="id-matricule"
              type="text"
              value={form.matricule}
              onChange={(e) => handleField('matricule', e.target.value)}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 px-3.5 py-2 font-mono text-sm"
            />
          </div>

          <div>
            <label htmlFor="id-tel" className="block text-xs font-medium text-slate-700">
              Téléphone personnel
            </label>
            <input
              id="id-tel"
              type="text"
              value={form.telephone}
              onChange={(e) => handleField('telephone', e.target.value)}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 px-3.5 py-2 font-mono text-sm"
            />
          </div>

          <div>
            <label htmlFor="id-email" className="block text-xs font-medium text-slate-700">
              Adresse e-mail
            </label>
            <input
              id="id-email"
              type="email"
              value={form.email}
              onChange={(e) => handleField('email', e.target.value)}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="id-grade" className="block text-xs font-medium text-slate-700">
              Grade / Titre
            </label>
            <input
              id="id-grade"
              type="text"
              placeholder="Ex. Instituteur (CAP)"
              value={form.grade}
              onChange={(e) => handleField('grade', e.target.value)}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
            />
          </div>

          {!isSuperAdmin && (
            <>
              <div>
                <label htmlFor="id-role" className="block text-xs font-medium text-slate-700">
                  Fonction sur l'école
                </label>
                <input
                  id="id-role"
                  type="text"
                  value={form.roleFonction}
                  disabled={lockRole || true}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2 text-sm text-slate-700"
                />
              </div>

              <div>
                <label htmlFor="id-ecole" className="block text-xs font-medium text-slate-700">
                  École rattachée (lecture seule)
                </label>
                <input
                  id="id-ecole"
                  type="text"
                  value={form.ecoleService}
                  disabled
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2 text-sm text-slate-700"
                />
              </div>
            </>
          )}

          <div>
            <label htmlFor="id-annee" className="block text-xs font-medium text-slate-700">
              Année scolaire
            </label>
            <input
              id="id-annee"
              type="text"
              value={form.anneeScolaire}
              onChange={(e) => handleField('anneeScolaire', e.target.value)}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 px-3.5 py-2 font-mono text-sm"
            />
          </div>
        </div>

        {/* Super-Admin Credentials Box */}
        {isSuperAdmin && onSaveAdminCredentials && (
          <div className="rounded-xl border border-teal-200 bg-teal-50/40 p-4 space-y-3">
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-teal-700" />
              <h4 className="font-display text-sm font-bold text-slate-900">
                Mes identifiants de connexion Administrateur
              </h4>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="admin-login-id" className="block text-xs font-medium text-slate-700">
                  Identifiant Administrateur
                </label>
                <input
                  id="admin-login-id"
                  type="text"
                  value={adminId}
                  onChange={(e) => setAdminId(e.target.value)}
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 font-mono text-sm"
                />
              </div>
              <div>
                <label htmlFor="admin-login-pwd" className="block text-xs font-medium text-slate-700">
                  Mot de passe Administrateur
                </label>
                <input
                  id="admin-login-pwd"
                  type="text"
                  value={adminPwd}
                  onChange={(e) => setAdminPwd(e.target.value)}
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 font-mono text-sm"
                />
              </div>
            </div>
          </div>
        )}

        {/* Teacher/Director assigned classes (read-only for decentralized school or editable for personal classes) */}
        {!isSuperAdmin && (
          <div>
            <span className="block text-xs font-medium text-slate-700 mb-2">
              Mes classes assignées
            </span>
            <div className="flex flex-wrap gap-2">
              {CLASS_LEVELS.map((cls) => {
                const selected = form.classesAssignees.includes(cls);
                return (
                  <button
                    key={cls}
                    type="button"
                    onClick={() => toggleClass(cls)}
                    className={`min-h-[36px] rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      selected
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
        )}

        <div className="flex justify-end border-t border-slate-100 pt-4">
          <button
            type="submit"
            className="min-h-[44px] rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 whitespace-nowrap shrink-0"
          >
            Enregistrer mes informations
          </button>
        </div>
      </form>

      {/* Offline Backup & Reset (Admin or Local User Export) */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
        <div>
          <h3 className="font-display text-base font-bold text-slate-900">
            Sauvegarde locale et restauration
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Exportez vos données hors ligne au format JSON ou restaurez une sauvegarde précédente.
          </p>
        </div>

        {backupError && (
          <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
            {backupError}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onExportBackup}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <Download className="h-4 w-4 text-teal-700" />
            <span>Exporter une sauvegarde (.json)</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={handleFileImport}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <Upload className="h-4 w-4 text-teal-700" />
            <span>Importer une sauvegarde</span>
          </button>

          {isSuperAdmin && (
            !confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-rose-200 bg-white px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Réinitialiser la plateforme</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setConfirmReset(false);
                    onResetDemo();
                  }}
                  className="min-h-[44px] rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
                >
                  Confirmer la réinitialisation
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="min-h-[44px] rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600"
                >
                  Annuler
                </button>
              </div>
            )
          )}
        </div>
      </section>
    </div>
  );
};
