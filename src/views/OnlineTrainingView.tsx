import React, { useState } from 'react';
import { BookOpen, Plus, Trash2 } from 'lucide-react';
import type { OnlineTrainingCourse } from '../types/education';
import { formatDateFr } from '../utils/dateFormat';

interface OnlineTrainingViewProps {
  trainings: OnlineTrainingCourse[];
  onAddTraining?: (training: OnlineTrainingCourse) => void;
  onDeleteTraining?: (id: string) => void;
  onUpdateStatus?: (id: string, statut: OnlineTrainingCourse['statut']) => void;
  isReadOnlyTeacher?: boolean;
  categoryTitle?: string;
  defaultTopic?: string;
}

export const OnlineTrainingView: React.FC<OnlineTrainingViewProps> = ({
  trainings = [],
  onAddTraining,
  onDeleteTraining,
  isReadOnlyTeacher = false,
  categoryTitle = 'Formations professionnelles continues',
  defaultTopic = '',
}) => {
  const [showForm, setShowForm] = useState(false);
  const [titre, setTitre] = useState(defaultTopic ? `${defaultTopic} — ` : '');
  const [formateur, setFormateur] = useState('');
  const [duree, setDuree] = useState('12 heures');
  const [description, setDescription] = useState('');
  const [statut, setStatut] = useState<OnlineTrainingCourse['statut']>('Inscrit');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!titre.trim() || !onAddTraining) return;
    const finalTitle =
      defaultTopic && !titre.toLowerCase().includes(defaultTopic.toLowerCase())
        ? `${defaultTopic} : ${titre.trim()}`
        : titre.trim();

    onAddTraining({
      id: `tr-${Date.now()}`,
      titre: finalTitle,
      formateur: formateur.trim() || 'Équipe pédagogique MNS',
      duree: duree.trim() || '12 heures',
      description: description.trim() || 'Module de renforcement des capacités.',
      statut,
      dateInscription: new Date().toISOString().slice(0, 10),
    });
    setTitre(defaultTopic ? `${defaultTopic} — ` : '');
    setFormateur('');
    setDescription('');
    setShowForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="font-display text-lg font-bold text-slate-900">
            {categoryTitle} ({trainings.length})
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Inscriptions, modules en cours et attestations de formation du personnel.
          </p>
        </div>

        {!isReadOnlyTeacher && onAddTraining && (
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            <span>{showForm ? 'Fermer' : 'Inscrire / Ajouter un module'}</span>
          </button>
        )}
      </div>

      {showForm && !isReadOnlyTeacher && (
        <form onSubmit={handleSubmit} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5 space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="tr-titre" className="block text-xs font-medium text-slate-700">
                Intitulé de la formation *
              </label>
              <input
                id="tr-titre"
                type="text"
                required
                value={titre}
                onChange={(e) => setTitre(e.target.value)}
                placeholder="Ex. Maîtrise des tableurs et bureautique"
                className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="tr-form" className="block text-xs font-medium text-slate-700">
                Formateur / Organisme
              </label>
              <input
                id="tr-form"
                type="text"
                value={formateur}
                onChange={(e) => setFormateur(e.target.value)}
                placeholder="Ex. Inspecteur / MNS"
                className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="tr-dur" className="block text-xs font-medium text-slate-700">
                Durée
              </label>
              <input
                id="tr-dur"
                type="text"
                value={duree}
                onChange={(e) => setDuree(e.target.value)}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="tr-statut" className="block text-xs font-medium text-slate-700">
                Statut
              </label>
              <select
                id="tr-statut"
                value={statut}
                onChange={(e) => setStatut(e.target.value as OnlineTrainingCourse['statut'])}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
              >
                <option value="Inscrit">Inscrit</option>
                <option value="En cours">En cours</option>
                <option value="Terminé">Terminé</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="tr-desc" className="block text-xs font-medium text-slate-700">
                Objectifs / Description
              </label>
              <textarea
                id="tr-desc"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="min-h-[40px] rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="min-h-[40px] rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800"
            >
              Enregistrer
            </button>
          </div>
        </form>
      )}

      {trainings.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center space-y-2">
          <BookOpen className="mx-auto h-10 w-10 text-slate-300" />
          <p className="text-sm font-medium text-slate-600">Aucune formation enregistrée dans cette rubrique.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {trainings.map((tr) => (
            <article key={tr.id} className="rounded-2xl border border-slate-200 bg-white p-5 space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h4 className="font-display text-sm font-bold text-slate-900">{tr.titre}</h4>
                  <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                    {tr.formateur} · {tr.duree} · {tr.statut}
                  </p>
                </div>
                {!isReadOnlyTeacher && onDeleteTraining && (
                  <button
                    type="button"
                    onClick={() => onDeleteTraining(tr.id)}
                    aria-label={`Supprimer ${tr.titre}`}
                    className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">{tr.description}</p>
              <p className="font-mono text-[11px] text-slate-400 tabular-nums">
                Inscrit le {formatDateFr(tr.dateInscription)}
              </p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
