import test from 'node:test';
import assert from 'node:assert/strict';
import { getExamPaperDownloadName } from './examPaperDownload';
import type { ExamPaper } from '../types/education';

test('getExamPaperDownloadName uses fileName if provided', () => {
  const paper: ExamPaper = {
    id: 'test-1',
    titre: 'Maths CE2',
    discipline: 'Mathématiques',
    classe: 'CE2',
    trimestre: 1,
    duree: '60 min',
    bareme: 20,
    consignes: 'Exercices',
    corrige: 'Corrigé',
    dateCreation: '2026-10-10',
    fileName: 'Fichier_Officiel_CE2.pdf',
  };
  assert.equal(getExamPaperDownloadName(paper), 'Fichier_Officiel_CE2.pdf');
});

test('getExamPaperDownloadName generates clean fallback filename if fileName missing', () => {
  const paper: ExamPaper = {
    id: 'test-2',
    titre: 'Évaluation formative 1 : Calcul & Problèmes',
    discipline: 'Mathématiques',
    classe: 'CM2',
    trimestre: 1,
    duree: '60 min',
    bareme: 20,
    consignes: 'Exercices',
    corrige: 'Corrigé',
    dateCreation: '2026-10-10',
  };
  const name = getExamPaperDownloadName(paper);
  assert.ok(name.startsWith('Epreuve_CM2_'));
  assert.ok(name.endsWith('.pdf'));
});
