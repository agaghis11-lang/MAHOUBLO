import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  KeyRound,
  LogIn,
  Mail,
  MessageCircle,
  Phone,
  WifiOff,
} from 'lucide-react';
import type {
  AdminCredentials,
  EducatorIdentity,
  SchoolInfo,
  SchoolTeacher,
  SchoolWorkspaceBundle,
} from '../types/education';
import {
  ADMIN_MAILTO_URL,
  ADMIN_TEL_URL,
  ADMIN_WHATSAPP_URL,
  authenticateAccount,
  validateEmailAddress,
} from '../utils/authLogic';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { BrandBackdrop } from './BrandBackdrop';
import { PWAInstallButton } from './PWAInstallButton';

type AuthPanelMode = 'home' | 'login' | 'contact';

interface AuthGateProps {
  adminCredentials: AdminCredentials;
  schools: SchoolInfo[];
  schoolWorkspaces: Record<string, SchoolWorkspaceBundle>;
  hasRegisteredAccount: boolean;
  existingIdentity: EducatorIdentity;
  teachers: SchoolTeacher[];
  onLoginSuccess: (result: {
    accountType: 'superadmin' | 'director' | 'teacher';
    schoolId: string | null;
    teacherId: string | null;
  }) => void;
}

export const AuthGate: React.FC<AuthGateProps> = ({
  adminCredentials,
  schools,
  schoolWorkspaces,
  hasRegisteredAccount,
  existingIdentity,
  teachers,
  onLoginSuccess,
}) => {
  const isOnline = useOnlineStatus();
  const [panel, setPanel] = useState<AuthPanelMode>('home');

  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const result = authenticateAccount({
      identifier: loginIdentifier,
      code: loginPassword,
      adminCredentials,
      schools,
      schoolWorkspaces,
      hasRegisteredAccount,
      directorIdentity: existingIdentity,
      teachers,
    });
    if (!result.ok) {
      setLoginError(result.error);
      return;
    }
    setLoginError(null);
    onLoginSuccess({
      accountType: result.accountType,
      schoolId: result.schoolId,
      teacherId: result.teacherId,
    });
  };

  return (
    <div className="relative min-h-screen text-slate-900 flex flex-col">
      <BrandBackdrop />

      {/* Compact Header */}
      <header className="relative z-10 border-b border-slate-200/80 bg-white/90 px-4 py-3.5 backdrop-blur-sm sm:px-8">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/assets/aistudio/MAHOUBLO_NOUBI_SERVICES_20260928_130154_c4082867.jpg"
              alt="Logo MAHOUBLO NOUBI SERVICES — MahoubloEduc"
              className="h-10 w-10 shrink-0 rounded-xl border border-slate-200 bg-white object-contain p-0.5"
            />
            <div className="min-w-0">
              <span className="font-display text-lg font-bold tracking-tight text-slate-900 block leading-tight">
                MahoubloEduc
              </span>
              <span className="text-[11px] text-slate-500 block truncate">
                MAHOUBLO NOUBI SERVICES
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {!isOnline && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-800">
                <WifiOff className="h-3.5 w-3.5" />
                Hors connexion
              </span>
            )}
            <PWAInstallButton />
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:py-12">
        {panel === 'home' && (
          <div className="mx-auto max-w-2xl space-y-6">
            <div className="text-center space-y-2">
              <img
                src="/assets/aistudio/MAHOUBLO_NOUBI_SERVICES_20260928_130154_c4082867.jpg"
                alt="Logo officiel MAHOUBLO NOUBI SERVICES"
                className="mx-auto h-20 w-20 rounded-2xl border border-slate-200 bg-white object-contain p-1 shadow-xs"
              />
              <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
                MahoubloEduc — Plateforme Officielle
              </h1>
              <p className="text-sm text-slate-600 max-w-md mx-auto">
                MAHOUBLO NOUBI SERVICES · Solution numérique dédiée aux directeurs d'école et enseignants.
              </p>
            </div>

            <div className="space-y-4 pt-4">
              {/* Band 1: CONNEXION */}
              <button
                type="button"
                onClick={() => {
                  setLoginError(null);
                  setPanel('login');
                }}
                className="group flex w-full cursor-pointer items-center justify-between gap-4 rounded-2xl border border-teal-800 border-b-[3px] border-b-teal-950/60 bg-teal-700 p-5 sm:p-6 text-left text-white shadow-sm transition-all duration-150 hover:-translate-y-0.5 hover:bg-teal-800 hover:shadow-lg active:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div className="flex h-13 w-13 shrink-0 items-center justify-center rounded-xl border border-white/20 bg-white/15">
                    <LogIn className="h-6 w-6 text-white" />
                  </div>
                  <div>
                    <span className="font-mono text-[11px] font-semibold text-teal-200 uppercase tracking-wider">
                      Accès Sécurisé
                    </span>
                    <h2 className="font-display text-lg sm:text-xl font-bold text-white">CONNEXION</h2>
                    <p className="mt-1 text-xs text-teal-100/95 leading-relaxed">
                      Accédez à votre espace avec votre identifiant et votre mot de passe de 8 caractères générés par l'administrateur.
                    </p>
                  </div>
                </div>
                <span className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl border border-white/25 bg-white/15 px-3.5 text-xs font-semibold text-white transition-all group-hover:bg-white group-hover:text-teal-800">
                  <span className="hidden sm:inline">Ouvrir</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </span>
              </button>

              {/* Band 2: PARLER A L'ADMINISTRATEUR */}
              <button
                type="button"
                onClick={() => setPanel('contact')}
                className="group flex w-full cursor-pointer items-center justify-between gap-4 rounded-2xl border border-slate-200 border-b-[3px] border-b-slate-300 bg-white p-5 sm:p-6 text-left shadow-sm transition-all duration-150 hover:-translate-y-0.5 hover:border-teal-600 hover:border-b-teal-700 hover:shadow-lg active:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div className="flex h-13 w-13 shrink-0 items-center justify-center rounded-xl border border-teal-200/80 bg-teal-50 text-teal-700 transition-colors group-hover:bg-teal-700 group-hover:text-white">
                    <MessageCircle className="h-6 w-6" />
                  </div>
                  <div>
                    <span className="font-mono text-[11px] font-semibold text-teal-700 uppercase tracking-wider">
                      Assistance & Accès École
                    </span>
                    <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900">
                      PARLER A L'ADMINISTRATEUR
                    </h2>
                    <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                      Contacter l'administrateur pour obtenir l'identifiant et le mot de passe de votre école (WhatsApp, e-mail ou téléphone).
                    </p>
                  </div>
                </div>
                <span className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-xs font-semibold text-slate-700 transition-all group-hover:border-teal-700 group-hover:bg-teal-700 group-hover:text-white">
                  <span className="hidden sm:inline">Contacter</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </span>
              </button>
            </div>
          </div>
        )}

        {/* PANEL: CONTACTER L'ADMINISTRATEUR (3 BOUTONS) */}
        {panel === 'contact' && (
          <div className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-5 sm:p-8 space-y-5 shadow-sm">
            <div>
              <button
                type="button"
                onClick={() => setPanel('home')}
                className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-semibold text-teal-700 hover:bg-teal-50 hover:text-teal-800"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Retour à l'accueil</span>
              </button>
              <h1 className="mt-2 font-display text-xl font-bold text-slate-900">
                Contacter l'administrateur
              </h1>
              <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                Choisissez votre moyen de contact pour obtenir les coordonnées d'accès (identifiant et mot de passe) de votre école.
              </p>
            </div>

            <div className="space-y-3.5 pt-1">
              {/* 1. Par WhatsApp */}
              <a
                href={ADMIN_WHATSAPP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex w-full cursor-pointer items-center justify-between gap-4 rounded-2xl border border-emerald-200 border-b-[3px] border-b-emerald-300 bg-white p-4 text-left shadow-xs transition-all duration-150 hover:-translate-y-0.5 hover:border-emerald-600 hover:border-b-emerald-700 hover:bg-emerald-50/40 hover:shadow-md active:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-700 text-white shadow-xs">
                    <MessageCircle className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="font-display text-base font-bold text-slate-900">
                      Par WhatsApp
                    </h2>
                    <p className="text-xs text-slate-600">
                      Ouvrir automatiquement la discussion WhatsApp avec l'administrateur
                    </p>
                  </div>
                </div>
                <span className="inline-flex h-9 shrink-0 items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-3 text-xs font-semibold text-emerald-800 transition-colors group-hover:bg-emerald-700 group-hover:text-white">
                  <span>Ouvrir</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </a>

              {/* 2. Par email */}
              <a
                href={ADMIN_MAILTO_URL}
                className="group flex w-full cursor-pointer items-center justify-between gap-4 rounded-2xl border border-blue-200 border-b-[3px] border-b-blue-300 bg-white p-4 text-left shadow-xs transition-all duration-150 hover:-translate-y-0.5 hover:border-blue-600 hover:border-b-blue-700 hover:bg-blue-50/40 hover:shadow-md active:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-700 text-white shadow-xs">
                    <Mail className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="font-display text-base font-bold text-slate-900">
                      Par email
                    </h2>
                    <p className="text-xs text-slate-600">
                      Ouvrir votre application Gmail pour envoyer un message à l'administrateur
                    </p>
                  </div>
                </div>
                <span className="inline-flex h-9 shrink-0 items-center gap-1 rounded-xl border border-blue-200 bg-blue-50 px-3 text-xs font-semibold text-blue-800 transition-colors group-hover:bg-blue-700 group-hover:text-white">
                  <span>Écrire</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </a>

              {/* 3. Par téléphone */}
              <a
                href={ADMIN_TEL_URL}
                className="group flex w-full cursor-pointer items-center justify-between gap-4 rounded-2xl border border-teal-200 border-b-[3px] border-b-teal-300 bg-white p-4 text-left shadow-xs transition-all duration-150 hover:-translate-y-0.5 hover:border-teal-600 hover:border-b-teal-700 hover:bg-teal-50/40 hover:shadow-md active:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-teal-700 text-white shadow-xs">
                    <Phone className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="font-display text-base font-bold text-slate-900">
                      Par téléphone
                    </h2>
                    <p className="text-xs text-slate-600">
                      Ouvrir l'application téléphone de votre appareil pour un appel direct
                    </p>
                  </div>
                </div>
                <span className="inline-flex h-9 shrink-0 items-center gap-1 rounded-xl border border-teal-200 bg-teal-50 px-3 text-xs font-semibold text-teal-800 transition-colors group-hover:bg-teal-700 group-hover:text-white">
                  <span>Appeler</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </a>
            </div>
          </div>
        )}

        {/* PANEL: CONNEXION */}
        {panel === 'login' && (
          <div className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-5 sm:p-8 space-y-5 shadow-xs">
            <div>
              <button
                type="button"
                onClick={() => setPanel('home')}
                className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-semibold text-teal-700 hover:text-teal-800"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Retour à l'accueil</span>
              </button>
              <h1 className="mt-2 font-display text-xl font-bold text-slate-900">
                Connexion à la plateforme
              </h1>
              <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                Saisissez l'identifiant et le mot de passe à 8 caractères fournis par l'administrateur (ou votre code d'accès enseignant).
              </p>
            </div>

            {loginError && (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800"
              >
                {loginError}
              </div>
            )}

            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label htmlFor="login-id" className="block text-xs font-medium text-slate-700">
                  Identifiant
                </label>
                <input
                  id="login-id"
                  type="text"
                  autoComplete="username"
                  placeholder="Ex. ECO-AKA01"
                  value={loginIdentifier}
                  onChange={(e) => setLoginIdentifier(e.target.value)}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 px-3.5 py-2 font-mono text-sm"
                />
              </div>

              <div>
                <label htmlFor="login-password" className="block text-xs font-medium text-slate-700">
                  Mot de passe (8 caractères)
                </label>
                <div className="relative mt-1">
                  <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="••••••••"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    className="min-h-[44px] w-full rounded-xl border border-slate-200 pl-9 pr-11 py-2 font-mono text-sm tracking-wider"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-700"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="min-h-[44px] w-full rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 transition-colors"
              >
                Se connecter
              </button>
            </form>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-slate-600 leading-relaxed">
                Pas encore de coordonnées école ? Contactez l'administrateur.
              </p>
              <button
                type="button"
                onClick={() => setPanel('contact')}
                className="inline-flex min-h-[38px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap"
              >
                <MessageCircle className="h-4 w-4" />
                <span>Contacter l'administrateur</span>
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

interface EmailCompletionModalProps {
  identity: EducatorIdentity;
  onSaveEmail: (email: string) => void;
}

export const EmailCompletionModal: React.FC<EmailCompletionModalProps> = ({
  identity,
  onSaveEmail,
}) => {
  const [email, setEmail] = useState(identity.email || '');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateEmailAddress(email)) {
      setError('Veuillez saisir une adresse e-mail valide (ex. nom@domaine.bj).');
      return;
    }
    setError(null);
    onSaveEmail(email.trim());
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="email-prompt-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
            <Mail className="h-5 w-5" />
          </div>
          <div>
            <h2 id="email-prompt-title" className="font-display text-lg font-bold text-slate-900">
              Complétez votre adresse e-mail
            </h2>
            <p className="text-xs text-slate-500">
              Compte actif pour {identity.prenoms} {identity.nom}
            </p>
          </div>
        </div>

        <p className="mt-3 text-sm text-slate-600">
          Veuillez renseigner votre adresse e-mail pour finaliser votre profil et vos documents.
        </p>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          <div>
            <label htmlFor="post-reg-email" className="block text-xs font-medium text-slate-700">
              Adresse e-mail *
            </label>
            <input
              id="post-reg-email"
              type="email"
              placeholder="exemple@educ.bj"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
            />
            {error && <p className="mt-1 text-xs text-rose-600">{error}</p>}
          </div>

          <button
            type="submit"
            className="min-h-[44px] w-full rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
          >
            Enregistrer mon e-mail et accéder à la plateforme
          </button>
        </form>
      </div>
    </div>
  );
};
