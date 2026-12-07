import React, { useState } from 'react';
import { Users, Phone, Mail, Plus, Trash2, Printer } from 'lucide-react';
import type { ParentAccount, ClassLevel, Student } from '../types/education';
import { CLASS_LEVELS } from '../utils/educationMath';
import { downloadParentsPdf } from '../utils/pdfExport';

interface ParentsViewProps {
  parents: ParentAccount[];
  students: Student[];
  onAddParent: (parent: ParentAccount) => void;
  onDeleteParent: (id: string) => void;
  isReadOnlyTeacher?: boolean;
}

export const ParentsView: React.FC<ParentsViewProps> = ({
  parents = [],
  students = [],
  onAddParent,
  onDeleteParent,
  isReadOnlyTeacher = false,
}) => {
  const [showForm, setShowForm] = useState(false);
  const [nomParent, setNomParent] = useState('');
  const [prenomsParent, setPrenomsParent] = useState('');
  const [telephone, setTelephone] = useState('');
  const [email, setEmail] = useState('');
  const [enfantNom, setEnfantNom] = useState(students[0] ? `${students[0].prenoms} ${students[0].nom}` : '');
  const [classeEnfant, setClasseEnfant] = useState<ClassLevel>(students[0]?.classe ?? 'CM2');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nomParent.trim() || !prenomsParent.trim() || !telephone.trim() || !onAddParent) return;

    const newParent: ParentAccount = {
      id: `parent_${Date.now()}`,
      nomParent: nomParent.trim().toUpperCase(),
      prenomsParent: prenomsParent.trim(),
      telephone: telephone.trim(),
      email: email.trim(),
      enfantNom: enfantNom.trim() || 'Élève non spécifié',
      classeEnfant,
      statutCompte: 'Actif',
    };

    onAddParent(newParent);
    setNomParent('');
    setPrenomsParent('');
    setTelephone('');
    setEmail('');
    setShowForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="font-display text-lg font-bold text-slate-900">
            09. Compte des Parents ({parents.length})
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Gestion des accès et des coordonnées des parents ou tuteurs d’élèves.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => downloadParentsPdf(parents)}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Printer className="h-4 w-4 text-teal-700" />
            <span>Imprimer (PDF)</span>
          </button>
          {!isReadOnlyTeacher && (
            <button
              type="button"
              onClick={() => setShowForm((v) => !v)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" />
              <span>Nouveau compte parent</span>
            </button>
          )}
        </div>
      </div>

      {showForm && !isReadOnlyTeacher && (
        <form onSubmit={handleSubmit} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5 space-y-4">
          <h4 className="font-display text-sm font-bold text-slate-900">
            Créer ou associer un compte parent
          </h4>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="par-nom" className="block text-xs font-medium text-slate-700 mb-1">Nom du parent *</label>
              <input
                id="par-nom"
                type="text"
                required
                value={nomParent}
                onChange={(e) => setNomParent(e.target.value)}
                placeholder="Ex. KOUTON"
                className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="par-prenoms" className="block text-xs font-medium text-slate-700 mb-1">Prénoms du parent *</label>
              <input
                id="par-prenoms"
                type="text"
                required
                value={prenomsParent}
                onChange={(e) => setPrenomsParent(e.target.value)}
                placeholder="Ex. Marc"
                className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="par-tel" className="block text-xs font-medium text-slate-700 mb-1">Téléphone / WhatsApp *</label>
              <input
                id="par-tel"
                type="text"
                required
                value={telephone}
                onChange={(e) => setTelephone(e.target.value)}
                placeholder="+229 01 97 00 00 00"
                className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-sm"
              />
            </div>
            <div>
              <label htmlFor="par-email" className="block text-xs font-medium text-slate-700 mb-1">E-mail (optionnel)</label>
              <input
                id="par-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="parent@example.com"
                className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="par-enfant" className="block text-xs font-medium text-slate-700 mb-1">Nom et prénoms de l'enfant *</label>
              <input
                id="par-enfant"
                type="text"
                required
                value={enfantNom}
                onChange={(e) => setEnfantNom(e.target.value)}
                placeholder="Ex. KOUTON Jessica"
                className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="par-classe" className="block text-xs font-medium text-slate-700 mb-1">Classe de l'enfant *</label>
              <select
                id="par-classe"
                value={classeEnfant}
                onChange={(e) => setClasseEnfant(e.target.value as ClassLevel)}
                className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
              >
                {CLASS_LEVELS.map((cls) => (
                  <option key={cls} value={cls}>{cls}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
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
              Enregistrer le compte parent
            </button>
          </div>
        </form>
      )}

      {parents.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-slate-500">
          <Users className="mx-auto h-10 w-10 text-slate-300 mb-2" />
          <p className="text-sm font-medium text-slate-600">Aucun compte parent enregistré pour le moment.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {parents.map((parent) => (
            <article key={parent.id} className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h4 className="font-display font-bold text-slate-900 truncate">
                    {parent.nomParent} {parent.prenomsParent}
                  </h4>
                  <p className="mt-0.5 text-xs font-medium text-teal-800">
                    Élève : {parent.enfantNom} · {parent.classeEnfant}
                  </p>
                </div>
                {!isReadOnlyTeacher && onDeleteParent && (
                  <button
                    type="button"
                    onClick={() => onDeleteParent(parent.id)}
                    aria-label={`Supprimer le compte de ${parent.nomParent}`}
                    className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>

              <div className="space-y-1.5 text-xs text-slate-600 border-t border-slate-100 pt-3">
                <div className="flex items-center gap-2">
                  <Phone className="h-3.5 w-3.5 text-slate-400" />
                  <span className="font-mono tabular-nums">{parent.telephone}</span>
                </div>
                {parent.email && (
                  <div className="flex items-center gap-2">
                    <Mail className="h-3.5 w-3.5 text-slate-400" />
                    <span className="truncate">{parent.email}</span>
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
