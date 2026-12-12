import { AI_GRADING_TIMEOUT_MS } from '../config/env';
import { api, request, requestEnvelope } from './client';
import { appendFile } from './formData';
import type {
  Assignment,
  CourseAssignments,
  PickedFile,
  Submission,
  UserRef,
} from '../types/models';

export interface AssignmentPayload {
  title: string;
  description?: string;
  /** ISO. Khi sửa: bỏ trống nếu không đổi hạn (backend chỉ kiểm tra hạn trong tương lai khi có gửi). */
  dueDate?: string;
  maxScore: number;
  file?: PickedFile | null;
}

function toAssignmentForm(payload: AssignmentPayload) {
  const form = new FormData();
  form.append('title', payload.title.trim());
  form.append('description', (payload.description ?? '').trim());
  if (payload.dueDate) {
    form.append('dueDate', payload.dueDate);
  }
  form.append('maxScore', String(payload.maxScore));
  if (payload.file) {
    appendFile(form, 'file', payload.file);
  }
  return form;
}

export const assignmentsApi = {
  listByCourse: (courseId: string) => api.get<CourseAssignments>(`/api/courses/${courseId}/assignments`),

  get: (id: string) => api.get<Assignment>(`/api/assignments/${id}`),

  create: (courseId: string, payload: AssignmentPayload) =>
    api.upload<Assignment>('POST', `/api/courses/${courseId}/assignments`, toAssignmentForm(payload)),

  update: (id: string, payload: AssignmentPayload) =>
    api.upload<Assignment>('PUT', `/api/assignments/${id}`, toAssignmentForm(payload)),

  remove: (id: string) => requestEnvelope<null>({ method: 'DELETE', url: `/api/assignments/${id}` }),
};

export const submissionsApi = {
  /** SV nộp bài: tối đa 10 file, field `files`. */
  submit: (assignmentId: string, files: PickedFile[]) => {
    const form = new FormData();
    files.forEach(file => appendFile(form, 'files', file));
    return api.upload<Submission>('POST', `/api/assignments/${assignmentId}/submissions`, form, AI_GRADING_TIMEOUT_MS);
  },

  mine: () => api.get<Submission[]>('/api/my/submissions'),

  byAssignment: (assignmentId: string) => api.get<Submission[]>(`/api/assignments/${assignmentId}/submissions`),

  notSubmitted: (assignmentId: string) =>
    api.get<(UserRef & { _id: string })[]>(`/api/assignments/${assignmentId}/submissions/not-submitted`),

  feedbacksByAssignment: (assignmentId: string) =>
    api.get<Submission[]>(`/api/assignments/${assignmentId}/feedbacks`),

  detail: (submissionId: string) => api.get<Submission>(`/api/submissions/${submissionId}`),

  /** AI chấm bài (Groq) — có thể mất vài chục giây. */
  gradeAI: (submissionId: string) =>
    request<Submission>({
      method: 'POST',
      url: `/api/submissions/${submissionId}/grade/ai`,
      timeout: AI_GRADING_TIMEOUT_MS,
    }),

  adjustScore: (submissionId: string, score: number) =>
    requestEnvelope<{ submission: Submission; adjusted: { oldScore: number; newScore: number } }>({
      method: 'PATCH',
      url: `/api/submissions/${submissionId}/score`,
      data: { score },
    }),

  sendFeedback: (submissionId: string, content: string) =>
    api.post<Submission>(`/api/submissions/${submissionId}/feedback`, { content }),

  revokeFeedback: (submissionId: string) => api.delete<Submission>(`/api/submissions/${submissionId}/feedback`),

  reply: (submissionId: string, content: string) =>
    api.post<Submission>(`/api/submissions/${submissionId}/reply`, { content }),
};
