import React, { useMemo, useState } from 'react';
import { Eye, EyeOff, Plus, Printer, Search, Trash2, X } from 'lucide-react';
import type { ClassLevel, ExamPaper, Trimester } from '../types/education';
import { CLASS_LEVELS } from '../utils/educationMath';
import { downloadExamPaperPdf } from '../utils/pdfExport';
import { formatDateFr } from '../utils/dateFormat';

interface ExamPapersViewProps {
  examPapers: ExamPaper[];
  onAddExamPaper: (paper: ExamPaper) => void;
  onDeleteExamPaper: (id: string) => void;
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

export const ExamPapersView: React.FC<ExamPapersViewProps> = ({
  examPapers,
  onAddExamPaper,
  onDeleteExamPaper,
}) => {
  const [selectedClass, setSelectedClass] = useState<'Toutes' | ClassLevel>('Toutes');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string>(examPapers[0]?.id ?? '');
  const [showCorrige, setShowCorrige] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);

  const [titre, setTitre] = useState('');
  const [discipline, setDiscipline] = useState(DISCIPLINES[0]);
  const [classe, setClasse] = useState<ClassLevel>('CM2');
  const [trimestre, setTrimestre] = useState<Trimester>(1);
  const [duree, setDuree] = useState('60 min');
  const [bareme, setBareme] = useState('20');
  const [consignes, setConsignes] = useState('');
  const [corrige, setCorrige] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const filteredPapers = useMemo(() => {
    return examPapers.filter((p) => {
      if (selectedClass !== 'Toutes' && p.classe !== selectedClass) return false;
      const q = search.trim().toLowerCase();
      if (!q) return true;
      return (
        p.titre.toLowerCase().includes(q) ||
        p.discipline.toLowerCase().includes(q)
      );
    });
  }, [examPapers, selectedClass, search]);

  const activePaper = useMemo(
    () => examPapers.find((p) => p.id === selectedId) ?? filteredPapers[0] ?? null,
    [examPapers, selectedId, filteredPapers]
  );

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!titre.trim() || !consignes.trim()) {
      setFormError("Le titre de l'épreuve et les consignes sont obligatoires.");
      return;
    }
    const created: ExamPaper = {
      id: `ep-${Date.now()}`,
      titre: titre.trim(),
      discipline,
      classe,
      trimestre,
      duree: duree.trim() || '60 min',
      bareme: Number(bareme) > 0 ? Number(bareme) : 20,
      consignes: consignes.trim(),
      corrige: corrige.trim() || 'Barème détaillé à compléter.',
      dateCreation: new Date().toISOString().slice(0, 10),
    };
    onAddExamPaper(created);
    setSelectedId(created.id);
    setTitre('');
    setConsignes('');
    setCorrige('');
    setFormError(null);
    setShowCreateModal(false);
  };

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900">
            Banque d'épreuves d'évaluations
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
            {examPapers.length} épreuves enregistrées · Devoirs, compositions et épreuves blanches prêts à imprimer
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreateModal(true)}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>Créer une épreuve</span>
        </button>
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
            aria-label="Rechercher une épreuve"
            placeholder="Titre ou discipline..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm"
          />
        </div>
      </div>

      {/* Split Layout */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        <div className="no-print space-y-2.5 lg:col-span-5">
          {filteredPapers.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500">
              Aucune épreuve trouvée pour ce filtre.
            </div>
          ) : (
            filteredPapers.map((paper) => {
              const isSelected = activePaper?.id === paper.id;
              return (
                <button
                  key={paper.id}
                  type="button"
                  onClick={() => setSelectedId(paper.id)}
                  className={`flex min-h-[72px] w-full items-center justify-between gap-3 rounded-2xl border p-4 text-left transition-colors ${
                    isSelected
                      ? 'border-teal-600 bg-teal-50/40'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-teal-700">
                      {paper.discipline} · {paper.classe} · T{paper.trimestre}
                    </p>
                    <p className="mt-0.5 truncate font-display text-sm font-bold text-slate-900">
                      {paper.titre}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                      Durée : {paper.duree} · Sur {paper.bareme} pts
                    </p>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Selected Exam Paper Preview */}
        <div className="lg:col-span-7">
          {activePaper ? (
            <article className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4">
                <div>
                  <p className="text-xs font-semibold text-teal-700">
                    {activePaper.discipline} · Classe {activePaper.classe} · Trimestre{' '}
                    {activePaper.trimestre}
                  </p>
                  <h3 className="mt-1 font-display text-xl font-bold text-slate-900">
                    {activePaper.titre}
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                    Durée : {activePaper.duree} · Barème : /{activePaper.bareme} · Créée le{' '}
                    {formatDateFr(activePaper.dateCreation)}
                  </p>
                </div>

                <div className="no-print flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowCorrige((s) => !s)}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    {showCorrige ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    <span>{showCorrige ? 'Masquer corrigé' : 'Voir le corrigé'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadExamPaperPdf(activePaper, showCorrige)}
                    aria-label="Imprimer l'épreuve en PDF"
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Printer className="h-4 w-4 text-teal-700" />
                    <span>Imprimer (PDF)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteExamPaper(activePaper.id)}
                    aria-label={`Supprimer ${activePaper.titre}`}
                    className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-200 text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="space-y-4">
                <div className="rounded-xl bg-slate-50 p-4">
                  <h4 className="text-xs font-semibold text-slate-700">Sujet et consignes</h4>
                  <pre className="mt-2 whitespace-pre-wrap font-sans text-sm leading-relaxed text-slate-800">
                    {activePaper.consignes}
                  </pre>
                </div>

                {showCorrige && (
                  <div className="rounded-xl border border-teal-200 bg-teal-50/50 p-4">
                    <h4 className="text-xs font-semibold text-teal-900">Éléments de corrigé & barème</h4>
                    <pre className="mt-2 whitespace-pre-wrap font-sans text-sm leading-relaxed text-teal-950">
                      {activePaper.corrige}
                    </pre>
                  </div>
                )}
              </div>
            </article>
          ) : null}
        </div>
      </div>

      {/* Create Exam Modal */}
      {showCreateModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="ep-modal-title"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
        >
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 id="ep-modal-title" className="font-display text-lg font-bold text-slate-900">
                Nouvelle épreuve d'évaluation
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

              <div>
                <label htmlFor="ep-titre" className="block text-xs font-medium text-slate-700">
                  Titre de l'épreuve *
                </label>
                <input
                  id="ep-titre"
                  type="text"
                  value={titre}
                  onChange={(e) => setTitre(e.target.value)}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label htmlFor="ep-disc" className="block text-xs font-medium text-slate-700">
                    Discipline
                  </label>
                  <select
                    id="ep-disc"
                    value={discipline}
                    onChange={(e) => setDiscipline(e.target.value)}
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                  >
                    {DISCIPLINES.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="ep-cls" className="block text-xs font-medium text-slate-700">
                    Classe
                  </label>
                  <select
                    id="ep-cls"
                    value={classe}
                    onChange={(e) => setClasse(e.target.value as ClassLevel)}
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                  >
                    {CLASS_LEVELS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="ep-trim" className="block text-xs font-medium text-slate-700">
                    Trimestre
                  </label>
                  <select
                    id="ep-trim"
                    value={trimestre}
                    onChange={(e) => setTrimestre(Number(e.target.value) as Trimester)}
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                  >
                    <option value={1}>Trimestre 1</option>
                    <option value={2}>Trimestre 2</option>
                    <option value={3}>Trimestre 3</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="ep-dur" className="block text-xs font-medium text-slate-700">
                    Durée
                  </label>
                  <input
                    id="ep-dur"
                    type="text"
                    value={duree}
                    onChange={(e) => setDuree(e.target.value)}
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="ep-bar" className="block text-xs font-medium text-slate-700">
                    Barème total
                  </label>
                  <input
                    id="ep-bar"
                    type="number"
                    min={5}
                    max={100}
                    value={bareme}
                    onChange={(e) => setBareme(e.target.value)}
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="ep-consignes" className="block text-xs font-medium text-slate-700">
                  Énoncé et consignes *
                </label>
                <textarea
                  id="ep-consignes"
                  rows={4}
                  value={consignes}
                  onChange={(e) => setConsignes(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label htmlFor="ep-corrige" className="block text-xs font-medium text-slate-700">
                  Corrigé et grille de notation
                </label>
                <textarea
                  id="ep-corrige"
                  rows={3}
                  value={corrige}
                  onChange={(e) => setCorrige(e.target.value)}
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
                  Enregistrer l'épreuve
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
