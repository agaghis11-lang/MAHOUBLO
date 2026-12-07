import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ChevronRight,
  Download,
  Eye,
  EyeOff,
  FileDown,
  FileEdit,
  FileSpreadsheet,
  FileText,
  FileUp,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {
  ClassLevel,
  EvaluationCategory,
  EvaluationNumber,
  ExamPaper,
  GradeCorrection,
  GradeRecord,
  Student,
  SubjectKey,
  Trimester,
} from '../types/education';
import { CLASS_LEVELS } from '../utils/educationMath';
import { downloadExamDocument } from '../utils/examPaperDownload';
import { formatDateFr } from '../utils/dateFormat';
import { GradesView } from './GradesView';
import { GradeCorrectionView } from './GradeCorrectionView';

interface EvaluationsWorkspaceViewProps {
  category: EvaluationCategory; // 'formative' | 'certificative'
  examPapers: ExamPaper[];
  onAddExamPaper: (paper: ExamPaper) => void;
  onDeleteExamPaper: (id: string) => void;

  // Grade management props (for formative evaluations)
  students?: Student[];
  grades?: GradeRecord[];
  gradeCorrections?: GradeCorrection[];
  onUpdateGrade?: (
    studentId: string,
    trimester: Trimester,
    subject: SubjectKey,
    score: number | null
  ) => void;
  onApplyGradeCorrection?: (correction: GradeCorrection) => void;
  onDeleteGradeCorrection?: (id: string) => void;
  onClearGradeCorrections?: () => void;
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

export const EvaluationsWorkspaceView: React.FC<EvaluationsWorkspaceViewProps> = ({
  category,
  examPapers,
  onAddExamPaper,
  onDeleteExamPaper,
  students = [],
  grades = [],
  gradeCorrections = [],
  onUpdateGrade,
  onApplyGradeCorrection,
  onDeleteGradeCorrection,
  onClearGradeCorrections,
}) => {
  const [activeEvaluation, setActiveEvaluation] = useState<EvaluationNumber | null>(null);
  const [formativeSubMode, setFormativeSubMode] = useState<'epreuves' | 'saisie' | 'rectifications'>(
    'epreuves'
  );
  const [selectedClass, setSelectedClass] = useState<'Toutes' | ClassLevel>('Toutes');
  const [search, setSearch] = useState('');

  // Modals state
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [previewPaper, setPreviewPaper] = useState<ExamPaper | null>(null);
  const [showCorrige, setShowCorrige] = useState(false);

  // Upload PDF state
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadDiscipline, setUploadDiscipline] = useState(DISCIPLINES[0]);
  const [uploadClass, setUploadClass] = useState<ClassLevel>('CM2');
  const [uploadDescription, setUploadDescription] = useState('');
  const [uploadFile, setUploadFile] = useState<{
    dataUrl: string;
    fileName: string;
    fileSize: string;
  } | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Create Exam Paper state
  const [createTitle, setCreateTitle] = useState('');
  const [createDiscipline, setCreateDiscipline] = useState(DISCIPLINES[0]);
  const [createClass, setCreateClass] = useState<ClassLevel>('CM2');
  const [createDuration, setCreateDuration] = useState('60 min');
  const [createBareme, setCreateBareme] = useState('20');
  const [createConsignes, setCreateConsignes] = useState('');
  const [createCorrige, setCreateCorrige] = useState('');
  const [createError, setCreateError] = useState<string | null>(null);

  // Filter papers for this category ('formative' or 'certificative')
  const categoryPapers = useMemo(() => {
    return examPapers.filter((p) => {
      if (category === 'formative') {
        return p.category === 'formative';
      }
      return p.category !== 'formative'; // defaults to certificative
    });
  }, [examPapers, category]);

  // Count papers by evaluation number (1, 2, 3)
  const evalCounts = useMemo(() => {
    const counts: Record<EvaluationNumber, { total: number; pdfs: number; concues: number }> = {
      1: { total: 0, pdfs: 0, concues: 0 },
      2: { total: 0, pdfs: 0, concues: 0 },
      3: { total: 0, pdfs: 0, concues: 0 },
    };
    categoryPapers.forEach((p) => {
      const evalNum = (p.evaluationNumber ?? p.trimestre) as EvaluationNumber;
      if (evalNum === 1 || evalNum === 2 || evalNum === 3) {
        counts[evalNum].total += 1;
        if (p.isPdfDeposit || p.pdfUrl) {
          counts[evalNum].pdfs += 1;
        } else {
          counts[evalNum].concues += 1;
        }
      }
    });
    return counts;
  }, [categoryPapers]);

  // Papers in the active evaluation band
  const activeEvalPapers = useMemo(() => {
    if (!activeEvaluation) return [];
    return categoryPapers.filter((p) => {
      const evalNum = (p.evaluationNumber ?? p.trimestre) as EvaluationNumber;
      return evalNum === activeEvaluation;
    });
  }, [categoryPapers, activeEvaluation]);

  // Count per class for active evaluation
  const activeEvalClassCounts = useMemo(() => {
    const counts: Record<string, number> = { Toutes: activeEvalPapers.length };
    CLASS_LEVELS.forEach((cls) => {
      counts[cls] = activeEvalPapers.filter((p) => p.classe === cls).length;
    });
    return counts;
  }, [activeEvalPapers]);

  // Filtered papers by selected class and search
  const filteredActivePapers = useMemo(() => {
    return activeEvalPapers.filter((p) => {
      if (selectedClass !== 'Toutes' && p.classe !== selectedClass) return false;
      const q = search.trim().toLowerCase();
      if (!q) return true;
      return (
        p.titre.toLowerCase().includes(q) ||
        p.discipline.toLowerCase().includes(q) ||
        (p.fileName && p.fileName.toLowerCase().includes(q))
      );
    });
  }, [activeEvalPapers, selectedClass, search]);

  // Handle PDF file selection
  const handlePdfFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setUploadError('Veuillez sélectionner un fichier PDF valide (.pdf).');
      return;
    }

    const sizeKb = (file.size / 1024).toFixed(0);
    const sizeFormatted = file.size > 1024 * 1024
      ? `${(file.size / (1024 * 1024)).toFixed(1)} Mo`
      : `${sizeKb} Ko`;

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      setUploadFile({
        dataUrl,
        fileName: file.name,
        fileSize: sizeFormatted,
      });
      if (!uploadTitle.trim()) {
        const defaultTitle = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]/g, ' ');
        setUploadTitle(defaultTitle);
      }
      setUploadError(null);
    };
    reader.onerror = () => {
      setUploadError('Erreur lors de la lecture du fichier PDF.');
    };
    reader.readAsDataURL(file);
  };

  // Submit PDF Deposit
  const handleUploadSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeEvaluation) return;
    if (!uploadTitle.trim()) {
      setUploadError('Le titre du document PDF est obligatoire.');
      return;
    }
    if (!uploadFile) {
      setUploadError('Veuillez sélectionner un fichier PDF à déposer.');
      return;
    }

    const newPaper: ExamPaper = {
      id: `pdf-dep-${Date.now()}`,
      titre: uploadTitle.trim(),
      discipline: uploadDiscipline,
      classe: uploadClass,
      trimestre: activeEvaluation as Trimester,
      category,
      evaluationNumber: activeEvaluation,
      duree: '60 min',
      bareme: 20,
      consignes:
        uploadDescription.trim() ||
        `Document officiel déposé en format PDF pour l'évaluation ${
          category === 'formative' ? 'formative' : 'certificative'
        } ${activeEvaluation} (${uploadClass}).`,
      corrige: 'Grille et barème de correction inclus dans le document PDF.',
      dateCreation: new Date().toISOString().slice(0, 10),
      isPdfDeposit: true,
      pdfUrl: uploadFile.dataUrl,
      fileName: uploadFile.fileName,
      fileSize: uploadFile.fileSize,
    };

    onAddExamPaper(newPaper);
    setUploadTitle('');
    setUploadDescription('');
    setUploadFile(null);
    setUploadError(null);
    setShowUploadModal(false);
  };

  // Submit Designed APC Exam
  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeEvaluation) return;
    if (!createTitle.trim() || !createConsignes.trim()) {
      setCreateError("Le titre de l'épreuve et les consignes sont obligatoires.");
      return;
    }

    const newPaper: ExamPaper = {
      id: `ep-apc-${Date.now()}`,
      titre: createTitle.trim(),
      discipline: createDiscipline,
      classe: createClass,
      trimestre: activeEvaluation as Trimester,
      category,
      evaluationNumber: activeEvaluation,
      duree: createDuration.trim() || '60 min',
      bareme: Number(createBareme) > 0 ? Number(createBareme) : 20,
      consignes: createConsignes.trim(),
      corrige: createCorrige.trim() || 'Barème détaillé à compléter.',
      dateCreation: new Date().toISOString().slice(0, 10),
      isPdfDeposit: false,
    };

    onAddExamPaper(newPaper);
    setCreateTitle('');
    setCreateConsignes('');
    setCreateCorrige('');
    setCreateError(null);
    setShowCreateModal(false);
  };

  const getEvaluationMetadata = (evalNum: EvaluationNumber) => {
    if (category === 'formative') {
      return {
        title: `Évaluation formative ${evalNum}`,
        badge: evalNum === 1 ? '1er Trimestre' : `${evalNum}ème Trimestre`,
        period: evalNum === 1 ? '1er Trimestre' : evalNum === 2 ? '2ème Trimestre' : '3ème Trimestre',
        description:
          evalNum === 1
            ? 'Épreuves, documents PDF et saisie des notes du premier trimestre'
            : evalNum === 2
            ? 'Épreuves, documents PDF et saisie des notes du deuxième trimestre'
            : 'Épreuves, documents PDF et saisie des notes du troisième trimestre',
      };
    }
    return {
      title: `Évaluation certificative ${evalNum}`,
      badge: `Étape ${evalNum}`,
      period:
        evalNum === 1
          ? 'Fin 1er Trimestre · Bilan d’étape 1'
          : evalNum === 2
          ? 'Fin 2ème Trimestre · Bilan d’étape 2'
          : 'Fin d’Année · Bilan terminal d’étape 3',
      description:
        evalNum === 1
          ? 'Devoirs de synthèse, bilans d’étape et épreuves blanches départementales'
          : evalNum === 2
          ? 'Épreuves certificatives d’étape 2, simulation CEP et compositions'
          : 'Validation finale, bilans annuels et épreuves types conformes au CEP national',
    };
  };

  // =========================================================================
  // 1. THREE BANDS LANDING VIEW (When activeEvaluation === null)
  // =========================================================================
  if (activeEvaluation === null) {
    const isFormative = category === 'formative';
    return (
      <section className="space-y-6">
        {/* Banner Header */}
        <div className="no-print rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="inline-flex items-center gap-2 rounded-lg bg-teal-50 px-2.5 py-1 text-xs font-bold text-teal-800 border border-teal-200/80">
                <FileText className="h-3.5 w-3.5" />
                <span>
                  {isFormative
                    ? '03. Rubrique Évaluations Formatives'
                    : '04. Rubrique Évaluations Certificatives'}
                </span>
              </div>
              <h2 className="mt-2 font-display text-xl font-bold text-slate-900">
                {isFormative
                  ? 'Évaluations formatives (3 bandes trimestrielles)'
                  : 'Évaluations certificatives (3 bandes d’étapes)'}
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-slate-600 max-w-2xl">
                {isFormative
                  ? 'Sélectionnez une bande d’évaluation pour consulter et télécharger les fichiers PDF ou épreuves conçues par classe, ou saisir les notes trimestrielles.'
                  : 'Sélectionnez une bande d’évaluation pour consulter et télécharger les devoirs, bilans d’étapes et épreuves déposées par classe.'}
              </p>
            </div>
            <span className="font-mono text-xs font-semibold tabular-nums text-slate-500 bg-slate-100 px-3 py-1.5 rounded-xl shrink-0 self-start sm:self-auto border border-slate-200">
              3 bandes disponibles
            </span>
          </div>
        </div>

        {/* 3 Clickable Bands */}
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {([1, 2, 3] as EvaluationNumber[]).map((evalNum) => {
            const meta = getEvaluationMetadata(evalNum);
            const stats = evalCounts[evalNum];
            return (
              <button
                key={evalNum}
                type="button"
                onClick={() => {
                  setActiveEvaluation(evalNum);
                  setFormativeSubMode('epreuves');
                  setSelectedClass('Toutes');
                }}
                className="group relative flex cursor-pointer flex-col justify-between rounded-2xl border border-slate-200 border-b-[4px] border-b-slate-300/90 bg-white p-6 text-left shadow-xs transition-all duration-150 hover:-translate-y-0.5 hover:border-teal-600 hover:border-b-teal-700 hover:shadow-lg active:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
              >
                <div>
                  {/* Badge & Number */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-sm font-black tabular-nums text-slate-700 bg-slate-100 group-hover:bg-teal-700 group-hover:text-white transition-colors px-3 py-1.5 rounded-xl border border-slate-200 group-hover:border-teal-700">
                        0{evalNum}
                      </span>
                      <span className="rounded-lg bg-teal-50 px-2.5 py-1 text-xs font-bold text-teal-800 border border-teal-200/80">
                        {meta.badge}
                      </span>
                    </div>

                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-700 border border-teal-100/80 group-hover:bg-teal-100 group-hover:scale-110 transition-all">
                      <FileDown className="h-4.5 w-4.5" />
                    </div>
                  </div>

                  {/* Title & Description */}
                  <div className="mt-5">
                    <h3 className="font-display text-lg font-bold text-slate-900 group-hover:text-teal-900 transition-colors">
                      {meta.title}
                    </h3>
                    <p className="mt-1 text-xs font-medium text-teal-700">{meta.period}</p>
                    <p className="mt-2 text-xs text-slate-500 leading-relaxed">
                      {meta.description}
                    </p>
                  </div>

                  {/* Document Counts */}
                  <div className="mt-4 rounded-xl bg-slate-50 p-3 border border-slate-100 space-y-1.5 text-xs text-slate-600">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">Fichiers PDF déposés :</span>
                      <span className="font-semibold tabular-nums text-slate-800">
                        {stats.pdfs} document{stats.pdfs > 1 ? 's' : ''}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">Épreuves conçues (APC) :</span>
                      <span className="font-semibold tabular-nums text-slate-800">
                        {stats.concues} épreuve{stats.concues > 1 ? 's' : ''}
                      </span>
                    </div>
                    <div className="flex items-center justify-between pt-1 border-t border-slate-200 font-semibold text-teal-900">
                      <span>Total à télécharger :</span>
                      <span className="tabular-nums">{stats.total} épreuves</span>
                    </div>
                  </div>
                </div>

                {/* Footer Action */}
                <div className="mt-6 flex items-center justify-between rounded-xl border border-slate-200/90 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-700 transition-colors group-hover:border-teal-700 group-hover:bg-teal-700 group-hover:text-white">
                  <span>Accéder à {meta.title}</span>
                  <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </div>
              </button>
            );
          })}
        </div>
      </section>
    );
  }

  // =========================================================================
  // 2. ACTIVE EVALUATION BAND VIEW (When activeEvaluation is 1, 2, or 3)
  // =========================================================================
  const meta = getEvaluationMetadata(activeEvaluation);
  const isFormative = category === 'formative';

  return (
    <div className="space-y-6">
      {/* Breadcrumb & Navigation Bar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-xs">
        <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
          <button
            type="button"
            onClick={() => setActiveEvaluation(null)}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="h-4 w-4 text-slate-500" />
            <span>
              {isFormative
                ? 'Retour aux 3 évaluations formatives'
                : 'Retour aux 3 évaluations certificatives'}
            </span>
          </button>

          <span aria-hidden="true" className="text-slate-300">
            /
          </span>

          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-bold tabular-nums text-teal-800 bg-teal-50 border border-teal-200/80 px-2.5 py-1 rounded-lg">
              0{activeEvaluation}
            </span>
            <span className="font-display text-sm font-bold text-slate-900">{meta.title}</span>
          </div>
        </div>

        {/* Quick evaluation switcher */}
        <div className="flex items-center gap-1.5">
          <span className="hidden sm:inline text-xs text-slate-500 font-medium mr-1">
            Changer de bande :
          </span>
          {([1, 2, 3] as EvaluationNumber[]).map((num) => (
            <button
              key={num}
              type="button"
              onClick={() => {
                setActiveEvaluation(num);
                setSelectedClass('Toutes');
              }}
              className={`min-h-[34px] px-3 py-1 text-xs font-bold rounded-lg transition-colors ${
                activeEvaluation === num
                  ? 'bg-teal-700 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {isFormative ? `Formative ${num}` : `Certificative ${num}`}
            </button>
          ))}
        </div>
      </div>

      {/* For formative evaluations: sub-tabs (Épreuves & Fichiers PDF / Saisie des notes / Rectifications) */}
      {isFormative && (
        <div className="no-print flex flex-wrap items-center gap-1 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xs w-fit">
          <button
            type="button"
            onClick={() => setFormativeSubMode('epreuves')}
            className={`flex min-h-[38px] items-center gap-2 rounded-xl px-4 py-1.5 text-xs font-bold transition-colors whitespace-nowrap ${
              formativeSubMode === 'epreuves'
                ? 'bg-teal-700 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <FileDown className="h-4 w-4" />
            <span>Fichiers PDF & Épreuves conçues ({activeEvalPapers.length})</span>
          </button>

          {onUpdateGrade && (
            <button
              type="button"
              onClick={() => setFormativeSubMode('saisie')}
              className={`flex min-h-[38px] items-center gap-2 rounded-xl px-4 py-1.5 text-xs font-bold transition-colors whitespace-nowrap ${
                formativeSubMode === 'saisie'
                  ? 'bg-teal-700 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <FileSpreadsheet className="h-4 w-4" />
              <span>Saisie des notes (T{activeEvaluation})</span>
            </button>
          )}

          {onApplyGradeCorrection && (
            <button
              type="button"
              onClick={() => setFormativeSubMode('rectifications')}
              className={`flex min-h-[38px] items-center gap-2 rounded-xl px-4 py-1.5 text-xs font-bold transition-colors whitespace-nowrap ${
                formativeSubMode === 'rectifications'
                  ? 'bg-teal-700 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <span>Rectifications ({gradeCorrections.length})</span>
            </button>
          )}
        </div>
      )}

      {/* SUB-VIEW 1: GRADES ENTRY (If formative & mode is 'saisie') */}
      {isFormative && formativeSubMode === 'saisie' && onUpdateGrade && (
        <GradesView
          students={students}
          grades={grades}
          onUpdateGrade={onUpdateGrade}
        />
      )}

      {/* SUB-VIEW 2: GRADE CORRECTIONS (If formative & mode is 'rectifications') */}
      {isFormative &&
        formativeSubMode === 'rectifications' &&
        onApplyGradeCorrection &&
        onDeleteGradeCorrection &&
        onClearGradeCorrections && (
          <GradeCorrectionView
            students={students}
            grades={grades}
            corrections={gradeCorrections}
            onApplyCorrection={onApplyGradeCorrection}
            onDeleteCorrection={onDeleteGradeCorrection}
            onClearCorrections={onClearGradeCorrections}
          />
        )}

      {/* SUB-VIEW 3: ÉPREUVES ET FICHIERS PDF DÉPOSÉS (Default & Certificative view) */}
      {(!isFormative || formativeSubMode === 'epreuves') && (
        <div className="space-y-6">
          {/* Action Header Card */}
          <div className="no-print flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between shadow-xs">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-800">
                <span className="font-mono font-bold">0{activeEvaluation}</span> · {meta.period}
              </div>
              <h3 className="font-display text-lg font-bold text-slate-900">
                {meta.title} : Banque d’épreuves & fichiers PDF déposés
              </h3>
              <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                {activeEvalPapers.length} documents disponibles pour téléchargement par classe
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setUploadError(null);
                  setShowUploadModal(true);
                }}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-amber-600 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-amber-700 transition-colors shadow-xs shrink-0"
              >
                <FileUp className="h-4 w-4" />
                <span>Déposer un fichier PDF</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setCreateError(null);
                  setShowCreateModal(true);
                }}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-teal-800 transition-colors shadow-xs shrink-0"
              >
                <Plus className="h-4 w-4" />
                <span>Concevoir une épreuve</span>
              </button>
            </div>
          </div>

          {/* Filters: Class Pills & Search */}
          <div className="no-print flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            {/* Class filter pills */}
            <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xs">
              <span className="px-2 text-xs font-bold text-slate-500 uppercase tracking-wide">
                Classe :
              </span>
              {(['Toutes', ...CLASS_LEVELS] as const).map((cls) => {
                const count = activeEvalClassCounts[cls] ?? 0;
                return (
                  <button
                    key={cls}
                    type="button"
                    onClick={() => setSelectedClass(cls)}
                    className={`flex min-h-[36px] items-center gap-1.5 rounded-xl px-3 py-1 text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                      selectedClass === cls
                        ? 'bg-teal-700 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                    }`}
                  >
                    <span>{cls}</span>
                    <span
                      className={`rounded-full px-1.5 py-0.2 text-[10px] tabular-nums font-semibold ${
                        selectedClass === cls
                          ? 'bg-teal-800/80 text-teal-100'
                          : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Search Input */}
            <div className="relative w-full lg:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                aria-label="Rechercher une épreuve ou un document PDF"
                placeholder="Discipline, titre ou fichier..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-xs sm:text-sm shadow-xs focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
              />
            </div>
          </div>

          {/* List of Exam Papers & Deposited PDFs */}
          {filteredActivePapers.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                <FileDown className="h-6 w-6" />
              </div>
              <h4 className="mt-3 font-display text-sm font-bold text-slate-800">
                Aucun document trouvé pour ce filtre
              </h4>
              <p className="mt-1 text-xs text-slate-500 max-w-md mx-auto">
                Aucun fichier PDF ou épreuve conçue n’est encore enregistré pour la classe{' '}
                <span className="font-semibold text-slate-700">« {selectedClass} »</span> dans{' '}
                {meta.title}.
              </p>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (selectedClass !== 'Toutes') {
                      setUploadClass(selectedClass);
                    }
                    setShowUploadModal(true);
                  }}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700"
                >
                  <FileUp className="h-4 w-4" />
                  <span>Déposer un PDF pour {selectedClass}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (selectedClass !== 'Toutes') {
                      setCreateClass(selectedClass);
                    }
                    setShowCreateModal(true);
                  }}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800"
                >
                  <Plus className="h-4 w-4" />
                  <span>Concevoir une épreuve</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredActivePapers.map((paper) => {
                const isPdf = Boolean(paper.isPdfDeposit || paper.pdfUrl);
                return (
                  <article
                    key={paper.id}
                    className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-shadow hover:shadow-md"
                  >
                    <div>
                      {/* Top Badges */}
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="rounded-lg bg-teal-100 px-2.5 py-1 font-mono text-xs font-bold text-teal-900 border border-teal-200/80">
                            {paper.classe}
                          </span>
                          <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 border border-slate-200">
                            {paper.discipline}
                          </span>
                        </div>

                        {/* Document type tag */}
                        {isPdf ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-bold text-rose-700 border border-rose-200">
                            <span className="h-1.5 w-1.5 rounded-full bg-rose-500 animate-pulse" />
                            PDF Déposé
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800 border border-emerald-200">
                            <FileEdit className="h-3 w-3" />
                            Épreuve conçue
                          </span>
                        )}
                      </div>

                      {/* Title & Metadata */}
                      <h4 className="mt-3 font-display text-base font-bold text-slate-900 leading-snug">
                        {paper.titre}
                      </h4>

                      {/* File or Exam info */}
                      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                        {isPdf ? (
                          <>
                            <span className="font-mono text-slate-600">
                              Fichier : {paper.fileName || 'Document.pdf'}
                            </span>
                            {paper.fileSize && <span>· {paper.fileSize}</span>}
                          </>
                        ) : (
                          <>
                            <span>Durée : {paper.duree}</span>
                            <span>· Barème : /{paper.bareme}</span>
                          </>
                        )}
                        <span>· Déposé le {formatDateFr(paper.dateCreation)}</span>
                      </div>

                      {/* Excerpt */}
                      <p className="mt-2.5 text-xs text-slate-600 line-clamp-3 leading-relaxed bg-slate-50 rounded-xl p-3 border border-slate-100">
                        {paper.consignes}
                      </p>
                    </div>

                    {/* Actions row */}
                    <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setPreviewPaper(paper);
                            setShowCorrige(false);
                          }}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-colors"
                        >
                          <Eye className="h-3.5 w-3.5 text-slate-500" />
                          <span>Aperçu</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onDeleteExamPaper(paper.id)}
                          aria-label={`Supprimer ${paper.titre}`}
                          title="Supprimer ce document"
                          className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl text-rose-600 hover:bg-rose-50 transition-colors"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      {/* Primary Download Button */}
                      <button
                        type="button"
                        onClick={() => downloadExamDocument(paper, false)}
                        aria-label={`Télécharger ${paper.titre} en format PDF`}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-teal-800 transition-colors shadow-xs"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>Télécharger (PDF)</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* =========================================================================
          MODAL 1: DÉPOSER UN FICHIER PDF
         ========================================================================= */}
      {showUploadModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="upload-modal-title"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
        >
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-700 border border-amber-200">
                  <FileUp className="h-5 w-5" />
                </div>
                <div>
                  <h3 id="upload-modal-title" className="font-display text-lg font-bold text-slate-900">
                    Déposer un fichier PDF
                  </h3>
                  <p className="text-xs text-slate-500">
                    {meta.title} · Classe {uploadClass}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowUploadModal(false)}
                aria-label="Fermer"
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleUploadSubmit} className="mt-4 space-y-4">
              {uploadError && (
                <div className="rounded-xl bg-rose-50 p-3 text-xs font-semibold text-rose-700 border border-rose-200">
                  {uploadError}
                </div>
              )}

              {/* Classe & Discipline */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="up-cls" className="block text-xs font-bold text-slate-700">
                    Classe destinataire *
                  </label>
                  <select
                    id="up-cls"
                    value={uploadClass}
                    onChange={(e) => setUploadClass(e.target.value as ClassLevel)}
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold"
                  >
                    {CLASS_LEVELS.map((c) => (
                      <option key={c} value={c}>
                        Classe {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="up-disc" className="block text-xs font-bold text-slate-700">
                    Discipline *
                  </label>
                  <select
                    id="up-disc"
                    value={uploadDiscipline}
                    onChange={(e) => setUploadDiscipline(e.target.value)}
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold"
                  >
                    {DISCIPLINES.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Title */}
              <div>
                <label htmlFor="up-titre" className="block text-xs font-bold text-slate-700">
                  Titre du document ou de l’épreuve *
                </label>
                <input
                  id="up-titre"
                  type="text"
                  placeholder="Ex : Épreuve de Mathématiques - Dénombrement et calculs"
                  value={uploadTitle}
                  onChange={(e) => setUploadTitle(e.target.value)}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  required
                />
              </div>

              {/* File input / deposit area */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Sélectionner le fichier PDF *
                </label>
                <div className="rounded-2xl border-2 border-dashed border-slate-300 p-5 text-center hover:border-teal-600 transition-colors bg-slate-50/70">
                  <input
                    type="file"
                    id="pdf-file-upload"
                    accept=".pdf,application/pdf"
                    onChange={handlePdfFileChange}
                    className="sr-only"
                  />
                  <label
                    htmlFor="pdf-file-upload"
                    className="flex flex-col items-center justify-center cursor-pointer"
                  >
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
                      <Upload className="h-6 w-6" />
                    </div>
                    {uploadFile ? (
                      <div className="mt-3">
                        <p className="font-display text-sm font-bold text-slate-900">
                          {uploadFile.fileName}
                        </p>
                        <p className="text-xs text-teal-700 font-semibold mt-0.5">
                          Taille : {uploadFile.fileSize} · Fichier PDF prêt
                        </p>
                        <span className="mt-2 inline-block rounded-lg bg-white px-3 py-1 text-xs font-semibold text-slate-600 border border-slate-200 shadow-2xs">
                          Cliquer pour changer de fichier
                        </span>
                      </div>
                    ) : (
                      <div className="mt-3">
                        <p className="font-display text-sm font-bold text-slate-800">
                          Cliquez pour choisir un document PDF
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Format accepté : .PDF uniquement (jusqu'à 15 Mo)
                        </p>
                      </div>
                    )}
                  </label>
                </div>
              </div>

              {/* Description / consignes */}
              <div>
                <label htmlFor="up-desc" className="block text-xs font-bold text-slate-700">
                  Consignes ou description (optionnel)
                </label>
                <textarea
                  id="up-desc"
                  rows={3}
                  placeholder="Précisez les instructions particulières pour les élèves ou enseignants..."
                  value={uploadDescription}
                  onChange={(e) => setUploadDescription(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              {/* Footer Buttons */}
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowUploadModal(false)}
                  className="min-h-[44px] rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={!uploadFile}
                  className="min-h-[44px] rounded-xl bg-amber-600 px-5 py-2 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-50 transition-colors shadow-xs"
                >
                  Déposer le document PDF
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL 2: CONCEVOIR UNE ÉPREUVE (APC)
         ========================================================================= */}
      {showCreateModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-modal-title"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
        >
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-700 border border-teal-200">
                  <FileEdit className="h-5 w-5" />
                </div>
                <div>
                  <h3 id="create-modal-title" className="font-display text-lg font-bold text-slate-900">
                    Concevoir une épreuve (APC)
                  </h3>
                  <p className="text-xs text-slate-500">
                    {meta.title} · Classe {createClass}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                aria-label="Fermer"
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="mt-4 space-y-4">
              {createError && (
                <div className="rounded-xl bg-rose-50 p-3 text-xs font-semibold text-rose-700 border border-rose-200">
                  {createError}
                </div>
              )}

              {/* Title */}
              <div>
                <label htmlFor="cr-titre" className="block text-xs font-bold text-slate-700">
                  Titre de l’épreuve *
                </label>
                <input
                  id="cr-titre"
                  type="text"
                  placeholder="Ex : Évaluation formative 1 - Les 4 opérations"
                  value={createTitle}
                  onChange={(e) => setCreateTitle(e.target.value)}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  required
                />
              </div>

              {/* Discipline & Classe */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="cr-disc" className="block text-xs font-bold text-slate-700">
                    Discipline *
                  </label>
                  <select
                    id="cr-disc"
                    value={createDiscipline}
                    onChange={(e) => setCreateDiscipline(e.target.value)}
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold"
                  >
                    {DISCIPLINES.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="cr-cls" className="block text-xs font-bold text-slate-700">
                    Classe *
                  </label>
                  <select
                    id="cr-cls"
                    value={createClass}
                    onChange={(e) => setCreateClass(e.target.value as ClassLevel)}
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold"
                  >
                    {CLASS_LEVELS.map((c) => (
                      <option key={c} value={c}>
                        Classe {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Durée & Barème */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="cr-dur" className="block text-xs font-bold text-slate-700">
                    Durée
                  </label>
                  <input
                    id="cr-dur"
                    type="text"
                    value={createDuration}
                    onChange={(e) => setCreateDuration(e.target.value)}
                    placeholder="Ex : 60 min"
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="cr-bar" className="block text-xs font-bold text-slate-700">
                    Barème total (pts)
                  </label>
                  <input
                    id="cr-bar"
                    type="number"
                    min={5}
                    max={100}
                    value={createBareme}
                    onChange={(e) => setCreateBareme(e.target.value)}
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-mono"
                  />
                </div>
              </div>

              {/* Énoncé et consignes */}
              <div>
                <label htmlFor="cr-consignes" className="block text-xs font-bold text-slate-700">
                  Énoncé, exercices et consignes *
                </label>
                <textarea
                  id="cr-consignes"
                  rows={4}
                  placeholder="Rédigez les exercices ou la situation d'évaluation..."
                  value={createConsignes}
                  onChange={(e) => setCreateConsignes(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm leading-relaxed"
                  required
                />
              </div>

              {/* Corrigé */}
              <div>
                <label htmlFor="cr-corrige" className="block text-xs font-bold text-slate-700">
                  Corrigé-type et grille de notation
                </label>
                <textarea
                  id="cr-corrige"
                  rows={3}
                  placeholder="Détaillez le barème par exercice et les réponses attendues..."
                  value={createCorrige}
                  onChange={(e) => setCreateCorrige(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm leading-relaxed"
                />
              </div>

              {/* Buttons */}
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="min-h-[44px] rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] rounded-xl bg-teal-700 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-800 transition-colors shadow-xs"
                >
                  Enregistrer l’épreuve
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL 3: APERÇU COMPLET DE L'ÉPREUVE / DU FICHIER
         ========================================================================= */}
      {previewPaper && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="preview-modal-title"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            {/* Header */}
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded-lg bg-teal-100 px-2.5 py-0.5 font-mono text-xs font-bold text-teal-900">
                    Classe {previewPaper.classe}
                  </span>
                  <span className="text-xs font-semibold text-slate-500">
                    {previewPaper.discipline} · {meta.title}
                  </span>
                </div>
                <h3 id="preview-modal-title" className="mt-1.5 font-display text-lg font-bold text-slate-900">
                  {previewPaper.titre}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                  Durée : {previewPaper.duree} · Barème : /{previewPaper.bareme} · Déposé le{' '}
                  {formatDateFr(previewPaper.dateCreation)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewPaper(null)}
                aria-label="Fermer"
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Content */}
            <div className="mt-4 space-y-4">
              {/* If deposited PDF, show file card */}
              {(previewPaper.isPdfDeposit || previewPaper.pdfUrl) && (
                <div className="flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50/60 p-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-100 text-rose-700">
                      <FileDown className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="font-display text-sm font-bold text-slate-900">
                        {previewPaper.fileName || 'Document_Officiel.pdf'}
                      </p>
                      <p className="text-xs text-slate-500">
                        Document officiel déposé · {previewPaper.fileSize || 'Format PDF'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => downloadExamDocument(previewPaper, false)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-teal-800 shadow-xs"
                  >
                    <Download className="h-4 w-4" />
                    <span>Télécharger</span>
                  </button>
                </div>
              )}

              {/* Consignes */}
              <div className="rounded-xl bg-slate-50 p-4 border border-slate-100">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Sujet, texte et consignes pédagogiques
                </h4>
                <pre className="mt-2 whitespace-pre-wrap font-sans text-sm leading-relaxed text-slate-800">
                  {previewPaper.consignes}
                </pre>
              </div>

              {/* Corrigé section */}
              {showCorrige && previewPaper.corrige && (
                <div className="rounded-xl border border-teal-200 bg-teal-50/60 p-4">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-teal-900">
                    Corrigé-type et grille de notation
                  </h4>
                  <pre className="mt-2 whitespace-pre-wrap font-sans text-sm leading-relaxed text-teal-950">
                    {previewPaper.corrige}
                  </pre>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowCorrige((s) => !s)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                {showCorrige ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                <span>{showCorrige ? 'Masquer le corrigé' : 'Afficher le corrigé'}</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewPaper(null)}
                  className="min-h-[40px] rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Fermer
                </button>
                <button
                  type="button"
                  onClick={() => downloadExamDocument(previewPaper, showCorrige)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white hover:bg-teal-800 shadow-xs"
                >
                  <Download className="h-4 w-4" />
                  <span>Télécharger en PDF</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
