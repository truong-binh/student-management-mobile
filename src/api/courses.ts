import { api, requestEnvelope } from './client';
import type {
  Announcement,
  Course,
  CourseList,
  Enrollment,
  EnrollmentPagination,
  GradeComponent,
  Material,
  PickedFile,
  StudentImportResult,
  Syllabus,
} from '../types/models';
import { appendFile } from './formData';

export interface CourseInfoPayload {
  courseCode: string;
  courseName: string;
  semester: string;
  credits: number;
  description?: string;
}

export const coursesApi = {
  list: (params: { page?: number; limit?: number; search?: string } = {}) =>
    api.get<CourseList>('/api/courses', { page: 1, limit: 100, ...params }),

  get: (id: string) => api.get<Course>(`/api/courses/${id}`),

  create: (courseInfo: CourseInfoPayload, gradeComponents: GradeComponent[]) =>
    api.post<Course>('/api/courses', { courseInfo, gradeComponents }),

  update: (id: string, payload: Partial<CourseInfoPayload>) => api.put<Course>(`/api/courses/${id}`, payload),

  remove: (id: string) => requestEnvelope<null>({ method: 'DELETE', url: `/api/courses/${id}` }),

  updateGradeConfig: (courseId: string, gradeComponents: GradeComponent[]) =>
    api.patch<GradeComponent[]>(`/api/courses/${courseId}/grade-config`, { gradeComponents }),

  // ── Sinh viên trong lớp ──────────────────────────────────────────
  students: async (courseId: string, params: { page: number; limit: number; search?: string }) => {
    const body = await requestEnvelope<Enrollment[]>({
      method: 'GET',
      url: `/api/courses/${courseId}/students`,
      params: { sortBy: 'userCode', sortOrder: 'asc', ...params },
    });
    return {
      items: body.data ?? [],
      pagination: (body.pagination as EnrollmentPagination | undefined) ?? {
        page: params.page,
        limit: params.limit,
        total: body.data?.length ?? 0,
        totalPages: 1,
      },
    };
  },

  addStudent: (courseId: string, userCode: string) =>
    requestEnvelope<Enrollment>({ method: 'POST', url: `/api/courses/${courseId}/students`, data: { userCode } }),

  removeStudent: (courseId: string, studentId: string) =>
    requestEnvelope<null>({ method: 'DELETE', url: `/api/courses/${courseId}/students/${studentId}` }),

  importStudentsExcel: (courseId: string, file: PickedFile) => {
    const form = new FormData();
    appendFile(form, 'file', file);
    return api.upload<StudentImportResult>('POST', `/api/courses/${courseId}/import-students-excel`, form);
  },

  exportStudentsPath: (courseId: string) => `/api/courses/${courseId}/export-students`,

  // ── Thông báo lớp ────────────────────────────────────────────────
  announcements: (courseId: string) => api.get<Announcement[]>(`/api/courses/${courseId}/announcements`),

  createAnnouncement: (courseId: string, content: string) =>
    api.post<Announcement>(`/api/courses/${courseId}/announcements`, { content }),

  deleteAnnouncement: (courseId: string, announcementId: string) =>
    requestEnvelope<null>({ method: 'DELETE', url: `/api/courses/${courseId}/announcements/${announcementId}` }),

  // ── Tài liệu ─────────────────────────────────────────────────────
  materials: (courseId: string) => api.get<Material[]>(`/api/courses/${courseId}/materials`),

  uploadMaterials: (courseId: string, files: PickedFile[], title?: string) => {
    const form = new FormData();
    files.forEach(file => appendFile(form, 'attachments', file));
    if (title?.trim()) {
      form.append('title', title.trim());
    }
    return api.upload<Material[]>('POST', `/api/courses/${courseId}/materials`, form);
  },

  renameMaterial: (courseId: string, materialId: string, title: string) =>
    api.patch<Material>(`/api/courses/${courseId}/materials/${materialId}`, { title }),

  deleteMaterial: (courseId: string, materialId: string) =>
    requestEnvelope<null>({ method: 'DELETE', url: `/api/courses/${courseId}/materials/${materialId}` }),

  // ── Đề cương ─────────────────────────────────────────────────────
  /** Backend trả `{}` khi lớp chưa có đề cương. */
  syllabus: async (courseId: string) => {
    const data = await api.get<Syllabus | Record<string, never>>(`/api/courses/${courseId}/syllabus`);
    return data && '_id' in data ? (data as Syllabus) : null;
  },

  uploadSyllabus: (courseId: string, file: PickedFile, title: string | undefined, replace: boolean) => {
    const form = new FormData();
    appendFile(form, 'files', file);
    if (title?.trim()) {
      form.append('title', title.trim());
    }
    return api.upload<Syllabus>(replace ? 'PATCH' : 'POST', `/api/courses/${courseId}/syllabus`, form);
  },

  deleteSyllabus: (courseId: string) =>
    requestEnvelope<null>({ method: 'DELETE', url: `/api/courses/${courseId}/syllabus` }),
};
