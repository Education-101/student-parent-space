export type Space = 'student' | 'parent';

export interface User {
  id: number;
  name: string;
  email: string; // the sign-in name
  role: 'STUDENT' | 'PARENT' | 'TEACHER' | 'ADMIN' | 'SUPER_ADMIN';
  schoolId: number | null;
  studentId: number | null;
  mustChangePassword: boolean;
}

export interface Child {
  id: number;
  name: string;
  class: { id: number; name: string } | null;
  school: { id: number; name: string };
}

type Named = { id: number; name: string } | null;

export interface Lesson {
  id: number;
  dayOfWeek: number; // 0 = Monday
  week: 'EVERY' | 'A' | 'B';
  startTime: string;
  endTime: string;
  subject: Named;
  teacher: Named;
  classroom: { id: number; name: string; code: string | null } | null;
}

export interface Week {
  monday: string; // YYYY-MM-DD
  week: 'A' | 'B';
  /** false until the school publishes its timetable from the desktop app */
  published: boolean;
  days: number[];
  lessons: Lesson[];
}

interface LessonRecord {
  id: number;
  date: string;
  startTime: string;
  endTime: string;
  subject: Named;
  teacher: Named;
}
export interface Mark extends LessonRecord {
  status: 'ABSENT' | 'LATE' | 'PRESENT';
  note: string | null;
}
export interface Exclusion extends LessonRecord {
  reason: string;
  note: string | null;
}
export interface History {
  totals: { present: number; absent: number; late: number; exclusions: number };
  attendance: Mark[];
  exclusions: Exclusion[];
}

export interface Notice {
  id: number;
  kind: 'ABSENCE' | 'LATE' | 'EXCLUSION' | 'REPORT';
  title: string;
  body: string;
  /** the lesson, for absence and exclusion notices */
  data: { studentId?: number; subject?: string | null; date?: string; startTime?: string; endTime?: string; reason?: string } | null;
  readAt: string | null;
  createdAt: string;
}
