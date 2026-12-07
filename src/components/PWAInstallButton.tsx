import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        aria-label="Installer l'application MahoubloEduc"
        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 whitespace-nowrap shrink-0"
      >
        <Download className="h-4 w-4 shrink-0" />
        {!compact && <span>Installer l'app</span>}
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setShowGuide(true)}
        aria-label="Installer hors connexion"
        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 whitespace-nowrap shrink-0"
      >
        <Smartphone className="h-4 w-4 shrink-0 text-teal-700" />
        {!compact && <span>{isIOS ? 'Installer sur iOS' : 'Mode hors ligne'}</span>}
      </button>

      {showGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-guide-title"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 id="pwa-guide-title" className="text-lg font-semibold text-slate-900">
                  Installer MahoubloEduc sur votre appareil
                </h3>
                <p className="mt-1 text-sm text-slate-600">
                  Accédez à vos fiches et relevés de notes même sans connexion internet.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Fermer la fenêtre d'installation"
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3 rounded-xl bg-slate-50 p-4 text-sm text-slate-700">
              {isIOS ? (
                <>
                  <p>
                    1. Appuyez sur le bouton <strong className="font-semibold text-slate-900">Partager</strong> dans Safari.
                  </p>
                  <p>
                    2. Faites défiler et sélectionnez <strong className="font-semibold text-slate-900">Sur l'écran d'accueil</strong>.
                  </p>
                </>
              ) : (
                <>
                  <p>
                    1. Ouvrez le menu de votre navigateur (<strong className="font-semibold text-slate-900">⋮</strong> en haut à droite).
                  </p>
                  <p>
                    2. Choisissez <strong className="font-semibold text-slate-900">Installer l'application</strong> ou <strong className="font-semibold text-slate-900">Ajouter à l'écran d'accueil</strong>.
                  </p>
                </>
              )}
              <p className="pt-1 text-xs text-slate-500">
                Toutes vos saisies sont enregistrées localement sur cet appareil dès leur validation.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 min-h-[44px] w-full rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-800"
            >
              Compris
            </button>
          </div>
        </div>
      )}
    </>
  );
};
