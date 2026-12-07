import type {
  AttendanceStatus,
  DailyStaffAttendanceRecord,
  SchoolTeacher,
  StaffAttendanceEntry,
} from '../types/education';

export interface StaffAttendanceSummary {
  total: number;
  presentCount: number;
  absentCount: number;
  lateCount: number;
  attendanceRate: number;
}

export function getWeekDatesForDate(dateStr: string): string[] {
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) {
    return [dateStr];
  }
  const [year, month, day] = parts;
  const base = new Date(Date.UTC(year, month - 1, day));
  const jsDay = base.getUTCDay(); // 0 = Sun, 1 = Mon, ... 6 = Sat
  const diffToMonday = jsDay === 0 ? -6 : 1 - jsDay;
  const monday = new Date(base.getTime() + diffToMonday * 86400000);

  const dates: string[] = [];
  for (let i = 0; i < 5; i += 1) {
    const d = new Date(monday.getTime() + i * 86400000);
    dates.push(d.toISOString().slice(0, 10));
  }
  return dates;
}

export function computeStaffAttendanceSummary(
  teachers: SchoolTeacher[],
  entries: StaffAttendanceEntry[]
): StaffAttendanceSummary {
  const total = teachers.length;
  if (total === 0) {
    return { total: 0, presentCount: 0, absentCount: 0, lateCount: 0, attendanceRate: 0 };
  }
  const map = new Map(entries.map((e) => [e.teacherId, e.status]));
  let presentCount = 0;
  let absentCount = 0;
  let lateCount = 0;

  for (const teacher of teachers) {
    const status = map.get(teacher.id) ?? 'Présent';
    if (status === 'Présent') presentCount += 1;
    else if (status === 'Absent') absentCount += 1;
    else lateCount += 1;
  }

  const attendanceRate = Math.round(((presentCount + lateCount) / total) * 100);
  return { total, presentCount, absentCount, lateCount, attendanceRate };
}

export function findTeacherAttendanceForDate(
  teacherId: string,
  date: string,
  records: DailyStaffAttendanceRecord[]
): StaffAttendanceEntry | null {
  const record = records.find((r) => r.date === date);
  if (!record) return null;
  return record.entries.find((e) => e.teacherId === teacherId) ?? null;
}

export interface TeacherAttendanceHistoryItem {
  date: string;
  entry: StaffAttendanceEntry;
}

export function getTeacherAttendanceHistory(
  teacherId: string,
  records: DailyStaffAttendanceRecord[]
): TeacherAttendanceHistoryItem[] {
  const items: TeacherAttendanceHistoryItem[] = [];
  for (const rec of records) {
    const entry = rec.entries.find((e) => e.teacherId === teacherId);
    if (entry) {
      items.push({ date: rec.date, entry });
    }
  }
  return items.sort((a, b) => b.date.localeCompare(a.date));
}

export interface StaffAttendanceExportRow {
  date: string;
  teacherName: string;
  matricule: string;
  classe: string;
  status: AttendanceStatus | 'Non renseigné';
  morningTime: string;
  eveningTime: string;
  note: string;
}

export function buildStaffAttendanceExportRows(params: {
  mode: 'day' | 'week';
  selectedDate: string;
  teachers: SchoolTeacher[];
  records: DailyStaffAttendanceRecord[];
}): { dates: string[]; rows: StaffAttendanceExportRow[] } {
  const dates =
    params.mode === 'week'
      ? getWeekDatesForDate(params.selectedDate)
      : [params.selectedDate];

  const rows: StaffAttendanceExportRow[] = [];
  for (const date of dates) {
    const record = params.records.find((r) => r.date === date);
    for (const teacher of params.teachers) {
      const entry = record?.entries.find((e) => e.teacherId === teacher.id);
      rows.push({
        date,
        teacherName: `${teacher.nom} ${teacher.prenoms}`,
        matricule: teacher.matricule,
        classe: teacher.classeTenue,
        status: entry ? entry.status : 'Non renseigné',
        morningTime: entry?.morningTime || '—',
        eveningTime: entry?.eveningTime || '—',
        note: entry?.note || '',
      });
    }
  }

  return { dates, rows };
}
