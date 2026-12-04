import type { AppNotification, Role } from '../types/models';
import type { AppStackParamList } from './types';

export type NavTarget = {
  [K in keyof AppStackParamList]: { screen: K; params: AppStackParamList[K] };
}[keyof AppStackParamList];

/**
 * Điều hướng khi bấm thông báo — cùng logic với Web (MainLayout), bổ sung GRADE_UPDATED.
 * Trả về null nếu thông báo không có đích phù hợp.
 */
export function notificationTarget(notification: AppNotification, role: Role): NavTarget | null {
  const courseId = notification.metadata?.courseId ? String(notification.metadata.courseId) : '';
  const assignmentId = notification.metadata?.assignmentId ? String(notification.metadata.assignmentId) : '';
  const submissionId = notification.metadata?.submissionId ? String(notification.metadata.submissionId) : '';
  const lecturer = role === 'LECTURER';

  switch (notification.type) {
    case 'ASSIGNMENT_NEW':
    case 'ASSIGNMENT_DEADLINE':
      if (!courseId || !assignmentId) {
        return null;
      }
      return lecturer
        ? { screen: 'AssignmentManage', params: { courseId, assignmentId } }
        : { screen: 'AssignmentSubmit', params: { courseId, assignmentId } };
    case 'SUBMISSION_GRADED':
      return !lecturer && courseId && assignmentId
        ? { screen: 'AssignmentResult', params: { courseId, assignmentId } }
        : null;
    case 'FEEDBACK_REPLIED':
      return !lecturer && courseId && assignmentId
        ? { screen: 'GradeAppeal', params: { courseId, assignmentId } }
        : null;
    case 'ANNOUNCEMENT_NEW':
      return courseId ? { screen: 'Announcements', params: { courseId } } : null;
    case 'MATERIAL_NEW':
    case 'SYLLABUS_NEW':
      if (!courseId) {
        return null;
      }
      return lecturer
        ? { screen: 'LecturerCourse', params: { courseId, tab: 'overview' } }
        : { screen: 'StudentCourse', params: { courseId, tab: 'overview' } };
    case 'GRADE_UPDATED':
      return !lecturer && courseId ? { screen: 'StudentCourse', params: { courseId, tab: 'grades' } } : null;
    case 'STUDENT_FEEDBACK':
      if (!lecturer) {
        return null;
      }
      if (submissionId) {
        return { screen: 'SubmissionReview', params: { submissionId } };
      }
      if (courseId && assignmentId) {
        return { screen: 'AssignmentManage', params: { courseId, assignmentId } };
      }
      return { screen: 'LecturerAppeals', params: undefined };
    default:
      return null;
  }
}
