import React, { useMemo, useState } from 'react';
import { BookOpenCheck, Check, Plus, Printer, Search, Trash2, X } from 'lucide-react';
import type { ClassLevel, LessonPlan } from '../types/education';
import { CLASS_LEVELS } from '../utils/educationMath';
import { downloadLessonPlanPdf } from '../utils/pdfExport';
import { formatDateFr } from '../utils/dateFormat';

interface LessonPlansViewProps {
  lessonPlans: LessonPlan[];
  onAddLessonPlan?: (plan: LessonPlan) => void;
  onUpdateLessonPlan?: (plan: LessonPlan) => void;
  onDeleteLessonPlan?: (id: string) => void;
}

const DISCIPLINES = [
  'Expression écrite',
  'Lecture',
  'Éducation Sociale (ES)',
  'Éducation Scientifique et Technologique (EST)',
  'Mathématiques',
  'Dictée',
  'Dessin',
  'Chant / Poésie / Conte',
  'Éducation Physique et Sportive (EPS)',
  'Éveil / Maternelle',
];

export const LessonPlansView: React.FC<LessonPlansViewProps> = ({
  lessonPlans = [],
  onAddLessonPlan,
  onUpdateLessonPlan,
  onDeleteLessonPlan,
}) => {
  const [selectedClass, setSelectedClass] = useState<'Toutes' | ClassLevel>('Toutes');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string>(lessonPlans[0]?.id ?? '');
  const [showCreateModal, setShowCreateModal] = useState(false);

  const [numeroFiche, setNumeroFiche] = useState('FP-01');
  const [discipline, setDiscipline] = useState(DISCIPLINES[0]);
  const [classe, setClasse] = useState<ClassLevel>('CM2');
  const [titre, setTitre] = useState('');
  const [sa, setSa] = useState('SA N°1');
  const [competence, setCompetence] = useState('');
  const [duree, setDuree] = useState('45 min');
  const [materiel, setMateriel] = useState('Tableau, ardoises, manuel officiel');
  const [introduction, setIntroduction] = useState('');
  const [realisation, setRealisation] = useState('');
  const [retourProjection, setRetourProjection] = useState('');
  const [statut, setStatut] = useState<LessonPlan['statut']>('Validée');
  const [formError, setFormError] = useState<string | null>(null);

  const filteredPlans = useMemo(() => {
    return lessonPlans.filter((p) => {
      if (selectedClass !== 'Toutes' && p.classe !== selectedClass) return false;
      const q = search.trim().toLowerCase();
      if (!q) return true;
      return (
        p.titre.toLowerCase().includes(q) ||
        p.discipline.toLowerCase().includes(q) ||
        p.numeroFiche.toLowerCase().includes(q)
      );
    });
  }, [lessonPlans, selectedClass, search]);

  const activePlan = useMemo(
    () => lessonPlans.find((p) => p.id === selectedId) ?? filteredPlans[0] ?? null,
    [lessonPlans, selectedId, filteredPlans]
  );

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!titre.trim() || !competence.trim()) {
      setFormError('Le titre de la séance et la compétence visée sont obligatoires.');
      return;
    }
    if (!onAddLessonPlan) return;
    const created: LessonPlan = {
      id: `fp-${Date.now()}`,
      numeroFiche: numeroFiche.trim() || `FP-${lessonPlans.length + 1}`,
      discipline,
      classe,
      titre: titre.trim(),
      sa: sa.trim() || 'SA N°1',
      competence: competence.trim(),
      duree: duree.trim() || '45 min',
      materiel: materiel.trim() || 'Tableau, cahiers',
      deroulement: {
        introduction: introduction.trim() || 'Rappel des acquis et mise en situation.',
        realisation: realisation.trim() || 'Activités de construction du savoir.',
        retourProjection: retourProjection.trim() || 'Synthèse et évaluation formative.',
      },
      dateSeance: new Date().toISOString().slice(0, 10),
      statut,
    };
    onAddLessonPlan(created);
    setSelectedId(created.id);
    setTitre('');
    setCompetence('');
    setIntroduction('');
    setRealisation('');
    setRetourProjection('');
    setFormError(null);
    setShowCreateModal(false);
  };

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900">
            Mes fiches pédagogiques (APC)
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
            {lessonPlans.length} fiche(s) enregistrée(s) · Préparation de séquences selon l’Approche Par Compétences
          </p>
        </div>

        {onAddLessonPlan && (
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            <span>Nouvelle fiche</span>
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="no-print flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-200/70 p-1">
          {(['Toutes', ...CLASS_LEVELS] as const).map((cls) => (
            <button
              key={cls}
              type="button"
              onClick={() => setSelectedClass(cls)}
              className={`min-h-[36px] rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                selectedClass === cls
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {cls}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            aria-label="Rechercher une fiche pédagogique"
            placeholder="Titre, numéro ou discipline..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm"
          />
        </div>
      </div>

      {/* Master-Detail Split */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        <div className="no-print space-y-2.5 lg:col-span-5">
          {filteredPlans.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center space-y-3">
              <BookOpenCheck className="mx-auto h-9 w-9 text-slate-300" />
              <p className="text-xs text-slate-500">
                Aucune fiche pédagogique enregistrée pour ce filtre.
              </p>
            </div>
          ) : (
            filteredPlans.map((plan) => {
              const isSelected = activePlan?.id === plan.id;
              return (
                <button
                  key={plan.id}
                  type="button"
                  onClick={() => setSelectedId(plan.id)}
                  className={`flex w-full items-center justify-between gap-3 rounded-2xl border p-4 text-left transition-colors ${
                    isSelected
                      ? 'border-teal-600 bg-teal-50/40'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-teal-700 tabular-nums">
                      {plan.numeroFiche} · {plan.discipline} · {plan.classe}
                    </p>
                    <p className="mt-0.5 truncate font-display text-sm font-bold text-slate-900">
                      {plan.titre}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                      {plan.sa} · {plan.duree} · {plan.statut}
                    </p>
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className="lg:col-span-7">
          {activePlan ? (
            <article className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4">
                <div>
                  <p className="text-xs font-semibold text-teal-700 tabular-nums">
                    {activePlan.numeroFiche} · {activePlan.discipline} · Classe {activePlan.classe} · {activePlan.sa}
                  </p>
                  <h3 className="mt-1 font-display text-xl font-bold text-slate-900">
                    {activePlan.titre}
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                    Durée : {activePlan.duree} · Séance du {formatDateFr(activePlan.dateSeance)} · Statut : {activePlan.statut}
                  </p>
                </div>

                <div className="no-print flex flex-wrap items-center gap-2">
                  {onUpdateLessonPlan && (
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateLessonPlan({
                          ...activePlan,
                          statut: activePlan.statut === 'Validée' ? 'Brouillon' : 'Validée',
                        })
                      }
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <Check className="h-4 w-4 text-teal-700" />
                      <span>
                        {activePlan.statut === 'Validée' ? 'Marquer brouillon' : 'Valider la fiche'}
                      </span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => downloadLessonPlanPdf(activePlan)}
                    aria-label="Imprimer la fiche pédagogique en PDF"
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Printer className="h-4 w-4 text-teal-700" />
                    <span>Imprimer (PDF)</span>
                  </button>
                  {onDeleteLessonPlan && (
                    <button
                      type="button"
                      onClick={() => onDeleteLessonPlan(activePlan.id)}
                      aria-label={`Supprimer ${activePlan.titre}`}
                      className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-slate-200 text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-4 text-sm">
                <div className="rounded-xl bg-slate-50 p-4 space-y-1.5">
                  <p className="text-xs font-semibold text-slate-700">Compétence visée</p>
                  <p className="text-slate-800">{activePlan.competence}</p>
                  <p className="pt-2 text-xs font-semibold text-slate-700">Matériel didactique</p>
                  <p className="text-slate-700">{activePlan.materiel}</p>
                </div>

                <div className="space-y-3">
                  <div className="rounded-xl border border-slate-200 p-4">
                    <h4 className="text-xs font-semibold text-teal-800">1. Introduction</h4>
                    <p className="mt-1 whitespace-pre-wrap text-slate-700">
                      {activePlan.deroulement.introduction}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 p-4">
                    <h4 className="text-xs font-semibold text-teal-800">2. Réalisation</h4>
                    <p className="mt-1 whitespace-pre-wrap text-slate-700">
                      {activePlan.deroulement.realisation}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 p-4">
                    <h4 className="text-xs font-semibold text-teal-800">3. Retour et projection</h4>
                    <p className="mt-1 whitespace-pre-wrap text-slate-700">
                      {activePlan.deroulement.retourProjection}
                    </p>
                  </div>
                </div>
              </div>
            </article>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500">
              Sélectionnez une fiche à gauche ou créez votre première fiche pédagogique.
            </div>
          )}
        </div>
      </div>

      {/* Create Lesson Plan Modal */}
      {showCreateModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="fp-modal-title"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 id="fp-modal-title" className="font-display text-lg font-bold text-slate-900">
                Nouvelle fiche pédagogique (APC)
              </h3>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                aria-label="Fermer"
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="mt-4 space-y-3.5">
              {formError && <p className="text-xs font-medium text-rose-600">{formError}</p>}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label htmlFor="fp-num" className="block text-xs font-medium text-slate-700">
                    N° de fiche
                  </label>
                  <input
                    id="fp-num"
                    type="text"
                    value={numeroFiche}
                    onChange={(e) => setNumeroFiche(e.target.value)}
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="fp-disc" className="block text-xs font-medium text-slate-700">
                    Discipline
                  </label>
                  <select
                    id="fp-disc"
                    value={discipline}
                    onChange={(e) => setDiscipline(e.target.value)}
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                  >
                    {DISCIPLINES.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="fp-cls" className="block text-xs font-medium text-slate-700">
                    Classe
                  </label>
                  <select
                    id="fp-cls"
                    value={classe}
                    onChange={(e) => setClasse(e.target.value as ClassLevel)}
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                  >
                    {CLASS_LEVELS.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label htmlFor="fp-titre" className="block text-xs font-medium text-slate-700">
                    Titre de la séance *
                  </label>
                  <input
                    id="fp-titre"
                    type="text"
                    value={titre}
                    onChange={(e) => setTitre(e.target.value)}
                    placeholder="Ex. La division des nombres entiers"
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="fp-sa" className="block text-xs font-medium text-slate-700">
                    SA / Durée
                  </label>
                  <input
                    id="fp-sa"
                    type="text"
                    value={sa}
                    onChange={(e) => setSa(e.target.value)}
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="fp-comp" className="block text-xs font-medium text-slate-700">
                  Compétence visée *
                </label>
                <input
                  id="fp-comp"
                  type="text"
                  value={competence}
                  onChange={(e) => setCompetence(e.target.value)}
                  placeholder="Ex. Résoudre des problèmes portant sur les quatre opérations"
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label htmlFor="fp-dur" className="block text-xs font-medium text-slate-700">Durée</label>
                  <input
                    id="fp-dur"
                    type="text"
                    value={duree}
                    onChange={(e) => setDuree(e.target.value)}
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="fp-mat" className="block text-xs font-medium text-slate-700">Matériel</label>
                  <input
                    id="fp-mat"
                    type="text"
                    value={materiel}
                    onChange={(e) => setMateriel(e.target.value)}
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="fp-statut" className="block text-xs font-medium text-slate-700">Statut</label>
                  <select
                    id="fp-statut"
                    value={statut}
                    onChange={(e) => setStatut(e.target.value as LessonPlan['statut'])}
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                  >
                    <option value="Validée">Validée</option>
                    <option value="Brouillon">Brouillon</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="fp-intro" className="block text-xs font-medium text-slate-700">
                  1. Introduction
                </label>
                <textarea
                  id="fp-intro"
                  rows={2}
                  value={introduction}
                  onChange={(e) => setIntroduction(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label htmlFor="fp-real" className="block text-xs font-medium text-slate-700">
                  2. Réalisation
                </label>
                <textarea
                  id="fp-real"
                  rows={2}
                  value={realisation}
                  onChange={(e) => setRealisation(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label htmlFor="fp-ret" className="block text-xs font-medium text-slate-700">
                  3. Retour et projection
                </label>
                <textarea
                  id="fp-ret"
                  rows={2}
                  value={retourProjection}
                  onChange={(e) => setRetourProjection(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="min-h-[44px] rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] rounded-xl bg-teal-700 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-800"
                >
                  Enregistrer la fiche
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
