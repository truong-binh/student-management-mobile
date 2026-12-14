import { notificationTarget } from '../src/navigation/notificationTarget';
import type { AppNotification, NotificationType } from '../src/types/models';

const n = (type: NotificationType, metadata: AppNotification['metadata'] = { courseId: 'c', assignmentId: 'a', submissionId: 's' }) =>
  ({ _id: '1', type, title: 't', message: 'm', isRead: false, createdAt: '', metadata }) as AppNotification;

describe('notificationTarget', () => {
  it('bài tập mới: SV → nộp bài, GV → quản lý bài', () => {
    expect(notificationTarget(n('ASSIGNMENT_NEW'), 'STUDENT')).toEqual({
      screen: 'AssignmentSubmit',
      params: { courseId: 'c', assignmentId: 'a' },
    });
    expect(notificationTarget(n('ASSIGNMENT_DEADLINE'), 'LECTURER')?.screen).toBe('AssignmentManage');
  });
  it('đã chấm / phản hồi phúc khảo (SV)', () => {
    expect(notificationTarget(n('SUBMISSION_GRADED'), 'STUDENT')?.screen).toBe('AssignmentResult');
    expect(notificationTarget(n('FEEDBACK_REPLIED'), 'STUDENT')?.screen).toBe('GradeAppeal');
  });
  it('phúc khảo mới (GV) → màn chấm bài', () => {
    expect(notificationTarget(n('STUDENT_FEEDBACK'), 'LECTURER')).toEqual({
      screen: 'SubmissionReview',
      params: { submissionId: 's' },
    });
    expect(notificationTarget(n('STUDENT_FEEDBACK', {}), 'LECTURER')?.screen).toBe('LecturerAppeals');
  });
  it('thông báo lớp, tài liệu, điểm', () => {
    expect(notificationTarget(n('ANNOUNCEMENT_NEW', { courseId: 'c' }), 'STUDENT')?.screen).toBe('Announcements');
    expect(notificationTarget(n('MATERIAL_NEW', { courseId: 'c' }), 'LECTURER')?.screen).toBe('LecturerCourse');
    expect(notificationTarget(n('GRADE_UPDATED', { courseId: 'c' }), 'STUDENT')).toEqual({
      screen: 'StudentCourse',
      params: { courseId: 'c', tab: 'grades' },
    });
  });
  it('thiếu metadata → null', () => {
    expect(notificationTarget(n('ASSIGNMENT_NEW', {}), 'STUDENT')).toBeNull();
    expect(notificationTarget(n('SUBMISSION_GRADED'), 'LECTURER')).toBeNull();
  });
});
