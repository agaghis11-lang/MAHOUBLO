import React, { useState } from 'react';
import { Award, Briefcase, Compass, Plus, Trash2 } from 'lucide-react';
import type { CareerEntry, EducatorIdentity } from '../types/education';
import { ClearHistoryButton } from '../components/ClearHistoryButton';

interface CareerPathViewProps {
  identity: EducatorIdentity;
  careerEntries: CareerEntry[];
  onAddCareerEntry: (entry: CareerEntry) => void;
  onDeleteCareerEntry: (id: string) => void;
  onClearCareerEntries?: () => void;
}

export const CareerPathView: React.FC<CareerPathViewProps> = ({
  identity,
  careerEntries,
  onAddCareerEntry,
  onDeleteCareerEntry,
  onClearCareerEntries,
}) => {
  const [showForm, setShowForm] = useState(false);
  const [anneeScolaire, setAnneeScolaire] = useState('2026 - 2027');
  const [ecole, setEcole] = useState(identity.ecoleService || '');
  const [commune, setCommune] = useState(identity.communeService || '');
  const [classeTenue, setClasseTenue] = useState(identity.classesAssignees.join(', ') || 'CM2');
  const [fonctionExercee, setFonctionExercee] = useState('Enseignant titulaire');
  const [diplomeOuFormation, setDiplomeOuFormation] = useState('');
  const [observations, setObservations] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!anneeScolaire.trim() || !ecole.trim() || !classeTenue.trim()) {
      setErrorMsg("L'année scolaire, l'école et la classe tenue sont obligatoires.");
      return;
    }
    setErrorMsg(null);
    onAddCareerEntry({
      id: `car-${Date.now()}`,
      anneeScolaire: anneeScolaire.trim(),
      ecole: ecole.trim(),
      commune: commune.trim() || identity.communeService,
      classeTenue: classeTenue.trim(),
      fonctionExercee: fonctionExercee.trim() || 'Enseignant titulaire',
      diplomeOuFormation: diplomeOuFormation.trim(),
      observations: observations.trim(),
    });
    setDiplomeOuFormation('');
    setObservations('');
    setShowForm(false);
  };

  return (
    <div className="space-y-6">
      {/* Header Summary for Teacher's Career */}
      <section className="rounded-2xl border border-slate-200 bg-white/95 p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
              <Compass className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Mon parcours professionnel
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Historique de vos affectations, classes tenues, diplômes et formations continues ({identity.prenoms} {identity.nom}).
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            <span>{showForm ? 'Fermer le formulaire' : 'Ajouter une étape'}</span>
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3 border-t border-slate-100 pt-4">
          <div className="rounded-xl bg-slate-50 p-3.5">
            <p className="text-[11px] font-medium text-slate-500">Grade actuel</p>
            <p className="mt-1 text-sm font-bold text-slate-900">{identity.grade}</p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3.5">
            <p className="text-[11px] font-medium text-slate-500">Poste en cours</p>
            <p className="mt-1 text-sm font-bold text-slate-900">{identity.ecoleService}</p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3.5">
            <p className="text-[11px] font-medium text-slate-500">Étapes enregistrées</p>
            <p className="mt-1 font-display text-xl font-bold tabular-nums text-teal-700">
              {careerEntries.length}
            </p>
          </div>
        </div>
      </section>

      {/* Add Career Step Form */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-slate-200 bg-white/95 p-5 sm:p-6 space-y-4"
        >
          <h3 className="font-display text-base font-semibold text-slate-900">
            Ajouter une étape à mon parcours
          </h3>

          {errorMsg && (
            <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
              {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="car-annee" className="block text-xs font-medium text-slate-700">
                Année(s) scolaire(s) *
              </label>
              <input
                id="car-annee"
                type="text"
                placeholder="Ex. 2024 - 2026"
                value={anneeScolaire}
                onChange={(e) => setAnneeScolaire(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 px-3.5 py-2 font-mono text-sm"
              />
            </div>

            <div>
              <label htmlFor="car-ecole" className="block text-xs font-medium text-slate-700">
                École d'exercice *
              </label>
              <input
                id="car-ecole"
                type="text"
                value={ecole}
                onChange={(e) => setEcole(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="car-commune" className="block text-xs font-medium text-slate-700">
                Commune
              </label>
              <input
                id="car-commune"
                type="text"
                value={commune}
                onChange={(e) => setCommune(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="car-classe" className="block text-xs font-medium text-slate-700">
                Classe(s) tenue(s) *
              </label>
              <input
                id="car-classe"
                type="text"
                placeholder="Ex. CM2 ou CE1 / CE2"
                value={classeTenue}
                onChange={(e) => setClasseTenue(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="car-fonction" className="block text-xs font-medium text-slate-700">
                Fonction exercée
              </label>
              <input
                id="car-fonction"
                type="text"
                value={fonctionExercee}
                onChange={(e) => setFonctionExercee(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="car-diplome" className="block text-xs font-medium text-slate-700">
                Diplôme ou formation suivie
              </label>
              <input
                id="car-diplome"
                type="text"
                placeholder="Ex. CAP, Séminaire APC..."
                value={diplomeOuFormation}
                onChange={(e) => setDiplomeOuFormation(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="car-obs" className="block text-xs font-medium text-slate-700">
                Observations / Résultats marquants
              </label>
              <textarea
                id="car-obs"
                rows={2}
                value={observations}
                onChange={(e) => setObservations(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              className="min-h-[44px] rounded-xl bg-teal-700 px-5 py-2 text-xs font-semibold text-white hover:bg-teal-800"
            >
              Enregistrer dans mon parcours
            </button>
          </div>
        </form>
      )}

      {/* Chronological Career Timeline */}
      <section className="rounded-2xl border border-slate-200 bg-white/95 p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <h3 className="font-display text-base font-semibold text-slate-900">
            Historique et chronologie des postes ({careerEntries.length})
          </h3>
          {careerEntries.length > 0 && onClearCareerEntries && (
            <ClearHistoryButton onConfirm={onClearCareerEntries} />
          )}
        </div>

        {careerEntries.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500">
            Aucune étape enregistrée dans votre parcours.
          </p>
        ) : (
          <div className="space-y-4">
            {careerEntries.map((entry) => (
              <article
                key={entry.id}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-teal-800 tabular-nums">
                      {entry.anneeScolaire}
                    </span>
                    <span aria-hidden="true" className="text-slate-300">·</span>
                    <span className="text-sm font-bold text-slate-900">{entry.ecole}</span>
                    {entry.commune && (
                      <span className="text-xs text-slate-500">({entry.commune})</span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-700">
                    <span className="inline-flex items-center gap-1.5">
                      <Briefcase className="h-3.5 w-3.5 text-teal-700" />
                      {entry.fonctionExercee} · Classe {entry.classeTenue}
                    </span>
                    {entry.diplomeOuFormation && (
                      <span className="inline-flex items-center gap-1.5 text-slate-600">
                        <Award className="h-3.5 w-3.5 text-amber-600" />
                        {entry.diplomeOuFormation}
                      </span>
                    )}
                  </div>

                  {entry.observations && (
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {entry.observations}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onDeleteCareerEntry(entry.id)}
                  aria-label={`Supprimer l'étape ${entry.anneeScolaire} à ${entry.ecole}`}
                  className="flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center self-end sm:self-start rounded-xl text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
