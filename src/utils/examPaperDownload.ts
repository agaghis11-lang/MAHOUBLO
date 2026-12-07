import type { ExamPaper } from '../types/education';
import { downloadExamPaperPdf } from './pdfExport';

export function getExamPaperDownloadName(paper: ExamPaper): string {
  if (paper.fileName && paper.fileName.trim().length > 0) {
    return paper.fileName.trim();
  }
  const cleanTitle = paper.titre
    .replace(/[^a-zA-Z0-9À-ÿ_-]+/g, '_')
    .slice(0, 50);
  return `Epreuve_${paper.classe}_${cleanTitle}.pdf`;
}

export function downloadExamDocument(paper: ExamPaper, includeCorrige = false): void {
  // If the paper has a real uploaded data URL or blob URL, download it directly
  if (paper.pdfUrl && (paper.pdfUrl.startsWith('data:application/pdf') || paper.pdfUrl.startsWith('blob:'))) {
    const link = document.createElement('a');
    link.href = paper.pdfUrl;
    link.download = getExamPaperDownloadName(paper);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return;
  }

  // Otherwise generate official APC PDF document
  downloadExamPaperPdf(paper, includeCorrige);
}
