import { api, requestEnvelope } from './client';
import { appendFile } from './formData';
import type {
  AttendanceImportResult,
  AttendanceRecord,
  FinalGradeResult,
  MyAttendance,
  NotificationPage,
  NotificationType,
  PickedFile,
  StudentGrade,
} from '../types/models';

export const attendanceApi = {
  /** GV: điểm danh toàn lớp (lọc theo tuần nếu có). */
  byCourse: (courseId: string, week?: number) =>
    api.get<AttendanceRecord[]>(`/api/attendance/${courseId}`, week ? { week } : undefined),

  /** SV: điểm danh của chính mình. */
  mine: (courseId: string) => api.get<MyAttendance>(`/api/attendance/${courseId}/me`),

  importExcel: (courseId: string, file: PickedFile) => {
    const form = new FormData();
    appendFile(form, 'file', file);
    return api.upload<AttendanceImportResult>('POST', `/api/attendance/${courseId}/import`, form);
  },
};

export const gradesApi = {
  inputComponent: (courseId: string, studentId: string, componentId: string, score: number) =>
    api.patch<StudentGrade>(`/api/courses/${courseId}/grades/students/${studentId}/components/${componentId}`, {
      score,
    }),

  inputFinal: (courseId: string, studentId: string, score: number) =>
    api.patch<StudentGrade>(`/api/courses/${courseId}/grades/students/${studentId}/final`, { score }),

  /** Trả `null` khi SV chưa có bản ghi điểm. */
  final: (courseId: string, studentId: string) =>
    api.get<FinalGradeResult | null>(`/api/courses/${courseId}/grades/students/${studentId}/final`),
};

export const notificationsApi = {
  list: (params: { page: number; limit: number; type?: NotificationType; isRead?: boolean }) =>
    api.get<NotificationPage>('/api/notifications', params),

  markRead: (id: string) => api.patch<unknown>(`/api/notifications/${id}/read`),

  markAllRead: () => api.patch<{ modifiedCount: number }>('/api/notifications/read-all'),

  remove: (id: string) => requestEnvelope<{ deleted: boolean }>({ method: 'DELETE', url: `/api/notifications/${id}` }),
};
