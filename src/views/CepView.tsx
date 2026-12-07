import React, { useState } from 'react';
import { Check, ClipboardList, Plus, Printer, Trash2, X } from 'lucide-react';
import type { CepCandidate, SchoolInfo } from '../types/education';
import { countCepPieces, isCepComplete, validateCepCandidate } from '../utils/educationMath';
import { downloadCepCandidatesPdf } from '../utils/pdfExport';
import { FrenchDateInput } from '../components/FrenchDateInput';
import { formatDateFr } from '../utils/dateFormat';

interface CepViewProps {
  candidates: CepCandidate[];
  school: SchoolInfo;
  onAddCandidate?: (candidate: CepCandidate) => void;
  onUpdateCandidate?: (candidate: CepCandidate) => void;
  onDeleteCandidate?: (id: string) => void;
  isReadOnly?: boolean;
}

export const CepView: React.FC<CepViewProps> = ({
  candidates = [],
  school,
  onAddCandidate,
  onUpdateCandidate,
  onDeleteCandidate,
  isReadOnly = false,
}) => {
  const [showModal, setShowModal] = useState(false);
  const [numeroTable, setNumeroTable] = useState('');
  const [nom, setNom] = useState('');
  const [prenoms, setPrenoms] = useState('');
  const [sexe, setSexe] = useState<'F' | 'M'>('F');
  const [dateNaissance, setDateNaissance] = useState('2014-05-12');
  const [lieuNaissance, setLieuNaissance] = useState(school.commune || '');
  const [nomPere, setNomPere] = useState('');
  const [nomMere, setNomMere] = useState('');
  const [centreExamen, setCentreExamen] = useState(school.nom || '');
  const [session, setSession] = useState('Juin 2026');
  const [epreuveEps, setEpreuveEps] = useState<'Apte' | 'Dispensé'>('Apte');
  const [observations, setObservations] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const completeCount = candidates.filter(isCepComplete).length;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateCepCandidate({
      nom,
      prenoms,
      dateNaissance,
      lieuNaissance,
      centreExamen,
    });
    if (!check.valid) {
      setErrorMsg(Object.values(check.errors)[0]);
      return;
    }
    if (!onAddCandidate) return;
    setErrorMsg(null);

    const created: CepCandidate = {
      id: `cep-${Date.now()}`,
      numeroTable: numeroTable.trim() || `CEP-${Math.floor(1000 + Math.random() * 9000)}`,
      nom: nom.trim().toUpperCase(),
      prenoms: prenoms.trim(),
      sexe,
      dateNaissance,
      lieuNaissance: lieuNaissance.trim(),
      nomPere: nomPere.trim(),
      nomMere: nomMere.trim(),
      centreExamen: centreExamen.trim(),
      session: session.trim() || 'Juin 2026',
      epreuveEps,
      pieces: {
        acteNaissance: true,
        photo: true,
        certificatScolarite: false,
        droitExamen: false,
      },
      observations: observations.trim(),
    };
    onAddCandidate(created);
    setNumeroTable('');
    setNom('');
    setPrenoms('');
    setNomPere('');
    setNomMere('');
    setObservations('');
    setShowModal(false);
  };

  const togglePiece = (
    candidate: CepCandidate,
    key: keyof CepCandidate['pieces']
  ) => {
    if (!onUpdateCandidate || isReadOnly) return;
    onUpdateCandidate({
      ...candidate,
      pieces: {
        ...candidate.pieces,
        [key]: !candidate.pieces[key],
      },
    });
  };

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="font-display text-lg font-bold text-slate-900">
            Inscriptions au CEP ({candidates.length} candidat(s))
          </h3>
          <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
            {completeCount} dossier(s) complet(s) sur {candidates.length} · Suivi des pièces officielles et numéros de table
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => downloadCepCandidatesPdf(school, candidates)}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Printer className="h-4 w-4 text-teal-700" />
            <span>Imprimer la liste (PDF)</span>
          </button>
          {!isReadOnly && onAddCandidate && (
            <button
              type="button"
              onClick={() => setShowModal(true)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" />
              <span>Inscrire un candidat</span>
            </button>
          )}
        </div>
      </div>

      {candidates.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center space-y-2">
          <ClipboardList className="mx-auto h-10 w-10 text-slate-300" />
          <p className="text-sm font-medium text-slate-600">Aucun candidat CEP enregistré.</p>
          <p className="text-xs text-slate-400">
            Inscrivez les élèves de CM2 et cochez les 4 pièces requises pour le dossier officiel.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <th className="p-3 font-semibold">N° Table</th>
                <th className="p-3 font-semibold">Candidat</th>
                <th className="p-3 font-semibold">Centre / Session</th>
                <th className="p-3 font-semibold">EPS</th>
                <th className="p-3 font-semibold">Pièces du dossier (4)</th>
                <th className="p-3 font-semibold">Statut</th>
                {!isReadOnly && onDeleteCandidate && (
                  <th className="p-3 text-right font-semibold">Actions</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {candidates.map((c) => {
                const count = countCepPieces(c);
                const complete = isCepComplete(c);
                return (
                  <tr key={c.id} className="hover:bg-slate-50/60">
                    <td className="p-3 font-mono font-semibold tabular-nums text-slate-900">
                      {c.numeroTable}
                    </td>
                    <td className="p-3">
                      <p className="font-semibold text-slate-900">
                        {c.nom} {c.prenoms}
                      </p>
                      <p className="text-[11px] text-slate-500 tabular-nums">
                        {c.sexe} · Né(e) le {formatDateFr(c.dateNaissance)} à {c.lieuNaissance}
                      </p>
                    </td>
                    <td className="p-3 text-slate-700">
                      {c.centreExamen}
                      <span className="block text-[11px] text-slate-400">{c.session}</span>
                    </td>
                    <td className="p-3 text-slate-700">{c.epreuveEps}</td>
                    <td className="p-3">
                      <div className="flex flex-wrap gap-2">
                        {(
                          [
                            ['acteNaissance', 'Acte'],
                            ['photo', 'Photo'],
                            ['certificatScolarite', 'Certificat'],
                            ['droitExamen', 'Quittance'],
                          ] as const
                        ).map(([key, label]) => {
                          const checked = c.pieces[key];
                          return (
                            <button
                              key={key}
                              type="button"
                              disabled={isReadOnly}
                              onClick={() => togglePiece(c, key)}
                              className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-medium transition-colors ${
                                checked
                                  ? 'border-teal-200 bg-teal-50 text-teal-800'
                                  : 'border-slate-200 bg-white text-slate-500'
                              }`}
                            >
                              {checked && <Check className="h-3 w-3" />}
                              <span>{label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </td>
                    <td className="p-3 font-semibold tabular-nums">
                      <span className={complete ? 'text-teal-700' : 'text-amber-700'}>
                        {complete ? 'Complet (4/4)' : `Incomplet (${count}/4)`}
                      </span>
                    </td>
                    {!isReadOnly && onDeleteCandidate && (
                      <td className="p-3 text-right">
                        <button
                          type="button"
                          onClick={() => onDeleteCandidate(c.id)}
                          aria-label={`Retirer ${c.nom} ${c.prenoms}`}
                          className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {showModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="cep-modal-title"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
        >
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 id="cep-modal-title" className="font-display text-lg font-bold text-slate-900">
                Inscription d'un candidat au CEP
              </h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                aria-label="Fermer"
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="mt-4 space-y-3.5">
              {errorMsg && <p className="text-xs font-medium text-rose-600">{errorMsg}</p>}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label htmlFor="cep-num" className="block text-xs font-medium text-slate-700">N° de table</label>
                  <input
                    id="cep-num"
                    type="text"
                    value={numeroTable}
                    onChange={(e) => setNumeroTable(e.target.value)}
                    placeholder="Auto si vide"
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="cep-nom" className="block text-xs font-medium text-slate-700">Nom *</label>
                  <input
                    id="cep-nom"
                    type="text"
                    value={nom}
                    onChange={(e) => setNom(e.target.value)}
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="cep-pre" className="block text-xs font-medium text-slate-700">Prénoms *</label>
                  <input
                    id="cep-pre"
                    type="text"
                    value={prenoms}
                    onChange={(e) => setPrenoms(e.target.value)}
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label htmlFor="cep-sexe" className="block text-xs font-medium text-slate-700">Sexe</label>
                  <select
                    id="cep-sexe"
                    value={sexe}
                    onChange={(e) => setSexe(e.target.value as 'F' | 'M')}
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                  >
                    <option value="F">Féminin</option>
                    <option value="M">Masculin</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="cep-dn" className="block text-xs font-medium text-slate-700">Date de naissance (jj/mm/aaaa) *</label>
                  <FrenchDateInput
                    id="cep-dn"
                    required
                    value={dateNaissance}
                    onChange={setDateNaissance}
                    wrapperClassName="relative mt-1 flex items-center"
                    className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                  />
                </div>
                <div>
                  <label htmlFor="cep-ln" className="block text-xs font-medium text-slate-700">Lieu de naissance *</label>
                  <input
                    id="cep-ln"
                    type="text"
                    value={lieuNaissance}
                    onChange={(e) => setLieuNaissance(e.target.value)}
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="cep-centre" className="block text-xs font-medium text-slate-700">Centre d'examen *</label>
                  <input
                    id="cep-centre"
                    type="text"
                    value={centreExamen}
                    onChange={(e) => setCentreExamen(e.target.value)}
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="cep-eps" className="block text-xs font-medium text-slate-700">Épreuve EPS</label>
                  <select
                    id="cep-eps"
                    value={epreuveEps}
                    onChange={(e) => setEpreuveEps(e.target.value as 'Apte' | 'Dispensé')}
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                  >
                    <option value="Apte">Apte</option>
                    <option value="Dispensé">Dispensé</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="cep-pere" className="block text-xs font-medium text-slate-700">Nom du père</label>
                  <input
                    id="cep-pere"
                    type="text"
                    value={nomPere}
                    onChange={(e) => setNomPere(e.target.value)}
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="cep-mere" className="block text-xs font-medium text-slate-700">Nom de la mère</label>
                  <input
                    id="cep-mere"
                    type="text"
                    value={nomMere}
                    onChange={(e) => setNomMere(e.target.value)}
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="cep-obs" className="block text-xs font-medium text-slate-700">Session / Observations</label>
                <div className="mt-1 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <input
                    type="text"
                    value={session}
                    onChange={(e) => setSession(e.target.value)}
                    placeholder="Session (Juin 2026)"
                    className="min-h-[42px] rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                  <input
                    id="cep-obs"
                    type="text"
                    value={observations}
                    onChange={(e) => setObservations(e.target.value)}
                    placeholder="Observations..."
                    className="min-h-[42px] rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="min-h-[44px] rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] rounded-xl bg-teal-700 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-800"
                >
                  Enregistrer le candidat
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
