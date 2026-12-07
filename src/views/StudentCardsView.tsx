import React, { useMemo, useState } from 'react';
import { Camera, IdCard, Printer, RefreshCw, Search } from 'lucide-react';
import type {
  CepCandidate,
  ClassLevel,
  EducatorIdentity,
  SchoolInfo,
  Student,
} from '../types/education';
import {
  CLASS_LEVELS,
  findStudentCepTableNumber,
  formatCirconscriptionHeader,
  formatDepartementGenitive,
  formatSchoolCardHeaderName,
} from '../utils/educationMath';
import {
  STUDENT_CARD_HEIGHT_CM,
  STUDENT_CARD_WIDTH_CM,
  downloadStudentCardsPdf,
} from '../utils/pdfExport';
import { ResilientImage } from '../components/ResilientImage';
import { formatDateFr } from '../utils/dateFormat';
import { processStudentPassportPhoto } from '../utils/photoCrop';

interface StudentCardsViewProps {
  students: Student[];
  school: SchoolInfo;
  identity: EducatorIdentity;
  cepCandidates?: CepCandidate[];
  onToggleCardStatus?: (studentId: string) => void;
  onUpdateStudentPhoto?: (studentId: string, photoUrl: string) => void;
  isReadOnly?: boolean;
}

export const StudentCardsView: React.FC<StudentCardsViewProps> = ({
  students = [],
  school,
  identity,
  cepCandidates = [],
  onToggleCardStatus,
  onUpdateStudentPhoto,
  isReadOnly = false,
}) => {
  const [selectedClass, setSelectedClass] = useState<'Toutes' | ClassLevel>('Toutes');
  const [search, setSearch] = useState('');
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);

  const filteredStudents = useMemo(() => {
    return students.filter((st) => {
      if (selectedClass !== 'Toutes' && st.classe !== selectedClass) return false;
      const q = search.trim().toLowerCase();
      if (!q) return true;
      return (
        st.nom.toLowerCase().includes(q) ||
        st.prenoms.toLowerCase().includes(q) ||
        st.matricule.toLowerCase().includes(q)
      );
    });
  }, [students, selectedClass, search]);

  const deptLine = `MATERNEL ET PRIMAIRE ${formatDepartementGenitive(school.departement)}`;
  const csLine = formatCirconscriptionHeader(school.circonscription, school.commune);
  const schoolLine = formatSchoolCardHeaderName(school.nom);
  const yearCompact = (identity.anneeScolaire || '2026-2027').replace(/\s+/g, '');
  const directorName = school.directeur || `${identity.prenoms} ${identity.nom}`.trim();
  const schoolPhone = school.telephone || identity.telephone || '';

  const handlePhotoUpload = async (
    studentId: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !onUpdateStudentPhoto) return;
    setPhotoError(null);
    setUploadingId(studentId);
    try {
      const normalizedDataUrl = await processStudentPassportPhoto(file);
      onUpdateStudentPhoto(studentId, normalizedDataUrl);
    } catch (err) {
      setPhotoError(
        err instanceof Error ? err.message : "Impossible d'importer la photo sélectionnée."
      );
    } finally {
      setUploadingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="font-display text-lg font-bold text-slate-900">
            Cartes d&apos;identité scolaire ({filteredStudents.length})
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Modèle officiel · Carte :{' '}
            <strong className="font-mono text-slate-700">
              {STUDENT_CARD_WIDTH_CM.toString().replace('.', ',')} cm ×{' '}
              {STUDENT_CARD_HEIGHT_CM.toString().replace('.', ',')} cm
            </strong>{' '}
            (10 cartes par feuille A4 · sans entête document) · Photo passeport :{' '}
            <strong className="font-mono text-slate-700">4,50 × 3,50</strong> · Année {yearCompact}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            <Printer className="h-4 w-4 text-teal-700" />
            <span>Imprimer (10 cartes / feuille)</span>
          </button>
          <button
            type="button"
            onClick={() => downloadStudentCardsPdf(school, identity, filteredStudents, cepCandidates)}
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap"
          >
            <Printer className="h-4 w-4" />
            <span>Télécharger PDF (10 cartes / feuille)</span>
          </button>
        </div>
      </div>

      {photoError && (
        <p className="no-print rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-700">
          {photoError}
        </p>
      )}

      {/* Filters */}
      <div className="no-print flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-200/70 p-1">
          {(['Toutes', ...CLASS_LEVELS] as const).map((cls) => (
            <button
              key={cls}
              type="button"
              onClick={() => setSelectedClass(cls)}
              className={`min-h-[34px] rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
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
            aria-label="Rechercher une carte scolaire"
            placeholder="Nom ou matricule..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm"
          />
        </div>
      </div>

      {filteredStudents.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center space-y-2">
          <IdCard className="mx-auto h-10 w-10 text-slate-300" />
          <p className="text-sm font-medium text-slate-600">Aucune carte scolaire à afficher.</p>
          <p className="text-xs text-slate-400">
            Ajoutez d’abord des élèves dans « 01. Elèves » pour générer leurs cartes officielles (9,5 cm × 5,5 cm).
          </p>
        </div>
      ) : (
        <div className="flex flex-wrap items-start gap-6 print:grid print:grid-cols-2 print:gap-x-[4mm] print:gap-y-[2.5mm] print:m-0 print:p-0">
          {filteredStudents.map((st) => {
            const tableNumber = findStudentCepTableNumber(st, cepCandidates);
            const isUploading = uploadingId === st.id;
            return (
              <div
                key={st.id}
                className="flex w-full max-w-[9.5cm] flex-col gap-1.5 sm:w-[9.5cm] print:w-[9.5cm] print:break-inside-avoid"
              >
                <article
                  data-testid="student-id-card"
                  data-card-dimensions="9.5cmx5.5cm"
                  className="font-serif flex w-full max-w-[9.5cm] aspect-[95/55] sm:w-[9.5cm] sm:h-[5.5cm] print:w-[9.5cm] print:h-[5.5cm] print:max-w-none flex-col justify-between overflow-hidden rounded-none border-[2.5px] border-black bg-white text-black shadow-xs print:shadow-none"
                >
                  {/* 1. Official Header with Benin Coat of Arms on Left & Right */}
                  <div className="flex items-center justify-between gap-1.5 px-1.5 pt-[3px] pb-[2px] shrink-0">
                    <img
                      src="/assets/benin_armoiries.jpg"
                      alt="Armoiries de la République du Bénin"
                      className="h-[38px] w-[42px] shrink-0 object-contain"
                    />

                    <div className="min-w-0 flex-1 text-center leading-[1.06]">
                      <p className="text-[6.6px] font-bold uppercase tracking-tight text-black">
                        DIRECTION DEPARTEMENTALE DES ENSEIGNEMENTS
                      </p>
                      <p className="text-[6.6px] font-bold uppercase tracking-tight text-black">
                        {deptLine}
                      </p>
                      <p
                        data-testid="student-card-dotted-divider"
                        aria-hidden="true"
                        className="my-[1px] text-center text-[7px] font-bold leading-[0.45] tracking-[0.6px] text-slate-500 select-none"
                      >
                        {'.'.repeat(15)}
                      </p>
                      <p className="text-[7.0px] font-bold uppercase text-[#1b4b7a] break-words">
                        {csLine}
                      </p>
                      <p className="text-[7.9px] font-bold uppercase leading-[1.08] text-[#8b0000] break-words">
                        {schoolLine}
                      </p>
                    </div>

                    <img
                      src="/assets/benin_armoiries.jpg"
                      alt=""
                      aria-hidden="true"
                      className="h-[38px] w-[42px] shrink-0 object-contain"
                    />
                  </div>

                  {/* 2. Royal Blue Full-Width Banner */}
                  <div className="bg-[#0b70b9] px-2 py-[2px] text-center text-white shrink-0">
                    <p className="text-[9px] font-bold uppercase tracking-wide leading-tight">
                      CARTE D&apos;IDENTITE SCOLAIRE : {yearCompact}
                    </p>
                  </div>

                  {/* 3. Main Card Body: 4,50x3,50 Photo + Blank Signing Space Left, 8 Candidate Fields Center, Director Right */}
                  <div className="flex flex-1 min-h-0 items-stretch gap-2.5 px-2 pt-[4px] pb-[3px]">
                    {/* Left column: 4,50 x 3,50 Photo + Open Blank Space Below for Candidate Signature */}
                    <div className="flex w-[1.66cm] shrink-0 flex-col items-center justify-start">
                      <div
                        data-testid="student-card-photo-box"
                        className="w-[1.66cm] aspect-[35/45] shrink-0 overflow-hidden border border-slate-300 bg-slate-100"
                      >
                        <ResilientImage
                          src={st.photoUrl}
                          alt={`${st.nom} ${st.prenoms}`}
                          fallbackLabel={`${st.nom} ${st.prenoms}`}
                          className="h-full w-full rounded-none object-cover"
                        />
                      </div>
                      <div
                        data-testid="student-card-signature-space"
                        aria-label="Espace libre pour la signature du candidat"
                        className="w-full flex-1"
                      />
                    </div>

                    {/* Center Candidate Fields (top-to-bottom balanced directly under blue banner) + Right Director Info */}
                    <div className="flex flex-1 min-w-0 items-stretch justify-between gap-2">
                      <div className="flex flex-1 min-w-0 flex-col justify-between py-[1px] text-[7.9px] leading-[1.12]">
                        <div className="grid grid-cols-[72px_minmax(0,1fr)] items-baseline gap-x-2">
                          <span className="font-bold text-black whitespace-nowrap">N° de Table :</span>
                          <span className="font-bold text-black break-words">{tableNumber}</span>
                        </div>
                        <div className="grid grid-cols-[72px_minmax(0,1fr)] items-baseline gap-x-2">
                          <span className="font-bold text-black whitespace-nowrap">Nom :</span>
                          <span className="font-bold text-black uppercase break-words">{st.nom}</span>
                        </div>
                        <div className="grid grid-cols-[72px_minmax(0,1fr)] items-baseline gap-x-2">
                          <span className="font-bold text-black whitespace-nowrap">Prénom (s) :</span>
                          <span className="font-bold text-[#1b4b7a] break-words">{st.prenoms}</span>
                        </div>
                        <div className="grid grid-cols-[72px_minmax(0,1fr)] items-baseline gap-x-2">
                          <span className="font-bold text-black whitespace-nowrap">Sexe :</span>
                          <span className="font-bold text-black">{st.sexe}</span>
                        </div>
                        <div className="grid grid-cols-[72px_minmax(0,1fr)] items-baseline gap-x-2">
                          <span className="font-bold text-black whitespace-nowrap">Date de naissance :</span>
                          <span className="font-bold text-black tabular-nums whitespace-nowrap">
                            {formatDateFr(st.dateNaissance)}
                          </span>
                        </div>
                        <div className="grid grid-cols-[72px_minmax(0,1fr)] items-baseline gap-x-2">
                          <span className="font-bold text-black whitespace-nowrap">Lieu de naissance :</span>
                          <span className="font-bold text-black uppercase break-words">
                            {st.lieuNaissance || school.commune || ''}
                          </span>
                        </div>
                        <div className="grid grid-cols-[72px_minmax(0,1fr)] items-baseline gap-x-2">
                          <span className="font-bold text-black whitespace-nowrap">N° matricule :</span>
                          <span className="font-bold text-black tabular-nums break-words">
                            {st.matricule}
                          </span>
                        </div>
                        <div className="grid grid-cols-[72px_minmax(0,1fr)] items-baseline gap-x-2">
                          <span className="font-bold text-black whitespace-nowrap">Classe :</span>
                          <span className="font-bold text-black">{st.classe}</span>
                        </div>
                      </div>

                      <div className="flex w-[88px] shrink-0 flex-col items-center justify-between pt-[38px] pb-[1px] text-center">
                        <span className="text-[7.8px] font-bold text-[#1b4b7a] leading-tight">
                          Le Directeur
                        </span>
                        <div className="w-full space-y-[1px] leading-[1.12]">
                          <p className="text-[7.3px] font-bold text-[#1b4b7a] break-words">
                            {directorName}
                          </p>
                          {schoolPhone && (
                            <p className="text-[6.9px] font-bold text-black tabular-nums break-words">
                              {schoolPhone}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 4. Bottom Benin Tricolor Flag Strip */}
                  <div className="px-[3px] pb-[3px] shrink-0">
                    <div className="grid h-[9px] w-full grid-cols-3">
                      <div className="bg-[#008751]" />
                      <div className="bg-[#fcd116]" />
                      <div className="bg-[#e8112d]" />
                    </div>
                  </div>
                </article>

                {/* Non-printable Card Control Strip: Photo 4,50x3,50 Upload + Card Status */}
                <div className="no-print flex flex-wrap items-center justify-between gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px]">
                  <div className="flex items-center gap-2">
                    <span
                      className={
                        st.statutCarte === 'Active'
                          ? 'font-semibold text-emerald-700'
                          : 'font-semibold text-amber-700'
                      }
                    >
                      Statut : {st.statutCarte}
                    </span>
                    {!isReadOnly && onToggleCardStatus && (
                      <button
                        type="button"
                        onClick={() => onToggleCardStatus(st.id)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10.5px] font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        <RefreshCw className="h-3 w-3" />
                        <span>Statut</span>
                      </button>
                    )}
                  </div>

                  {!isReadOnly && onUpdateStudentPhoto && (
                    <label className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-teal-200 bg-teal-50 px-2 py-0.5 text-[10.5px] font-semibold text-teal-800 hover:bg-teal-100">
                      <Camera className="h-3 w-3" />
                      <span>
                        {isUploading
                          ? 'Recadrage...'
                          : st.photoUrl
                            ? 'Changer photo (4,50×3,50)'
                            : 'Importer photo (4,50×3,50)'}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        aria-label={`Importer la photo 4,50 x 3,50 de ${st.nom} ${st.prenoms}`}
                        onChange={(e) => handlePhotoUpload(st.id, e)}
                        disabled={isUploading}
                        className="sr-only"
                      />
                    </label>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
