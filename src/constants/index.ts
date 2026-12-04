import type { Tone } from '../theme';
import type {
  AttendanceStatus,
  FeedbackStatus,
  GradeComponent,
  GradeComponentType,
  NotificationType,
} from '../types/models';

export const ATTENDANCE_LABELS: Record<AttendanceStatus, { label: string; short: string; tone: Tone }> = {
  PRESENT: { label: 'Có mặt', short: 'CM', tone: 'success' },
  LATE: { label: 'Đi muộn', short: 'MS', tone: 'warning' },
  EXCUSED: { label: 'Nghỉ có phép', short: 'P', tone: 'info' },
  ABSENT: { label: 'Vắng', short: 'KP', tone: 'danger' },
};

/** Nhãn phúc khảo phía sinh viên. */
export const APPEAL_STUDENT_LABELS: Record<FeedbackStatus, { label: string; tone: Tone }> = {
  NONE: { label: 'Chưa gửi', tone: 'neutral' },
  PENDING: { label: 'Đang xử lý', tone: 'warning' },
  RESOLVED: { label: 'Đã giải quyết', tone: 'success' },
};

/** Nhãn phúc khảo phía giảng viên. */
export const APPEAL_LECTURER_LABELS: Record<FeedbackStatus, { label: string; tone: Tone }> = {
  NONE: { label: 'Không có', tone: 'neutral' },
  PENDING: { label: 'Chưa trả lời', tone: 'warning' },
  RESOLVED: { label: 'Đã trả lời', tone: 'success' },
};

export const GRADE_COMPONENT_TYPES: Record<GradeComponentType, string> = {
  ATTENDANCE: 'Điểm danh',
  ASSIGNMENT: 'Bài tập',
  MIDTERM: 'Giữa kỳ',
  FINAL_EXAM: 'Cuối kỳ',
  OTHER: 'Khác',
};

/**
 * Cấu trúc điểm mặc định khi tạo lớp — cùng trọng số/loại/bắt buộc với Web (CourseModal),
 * bỏ phần chữ hướng dẫn lẫn trong tên đầu điểm.
 */
export const DEFAULT_GRADE_COMPONENTS: GradeComponent[] = [
  { name: 'Điểm danh', type: 'ATTENDANCE', weight: 10, isMandatory: true },
  { name: 'Bài tập', type: 'ASSIGNMENT', weight: 15, isMandatory: false },
  { name: 'Thuyết trình', type: 'OTHER', weight: 10, isMandatory: false },
  { name: 'Bài tập nhóm', type: 'OTHER', weight: 10, isMandatory: false },
  { name: 'Giữa kỳ', type: 'MIDTERM', weight: 15, isMandatory: false },
  { name: 'Cuối kỳ', type: 'FINAL_EXAM', weight: 40, isMandatory: true },
];

/** Danh sách học kỳ cùng định dạng Web: "Học kỳ 1 - 2025", "Học kỳ Hè - 2025"… */
export function semesterOptions(currentYear: number = new Date().getFullYear()): string[] {
  const options: string[] = [];
  for (let year = 2023; year <= currentYear + 1; year++) {
    options.push(`Học kỳ 1 - ${year}`, `Học kỳ 2 - ${year}`, `Học kỳ Hè - ${year}`);
  }
  return options;
}

export const NOTIFICATION_META: Record<NotificationType, { label: string; tone: Tone }> = {
  ASSIGNMENT_NEW: { label: 'Bài tập mới', tone: 'primary' },
  ASSIGNMENT_DEADLINE: { label: 'Sắp đến hạn nộp', tone: 'warning' },
  SUBMISSION_GRADED: { label: 'Bài nộp đã chấm', tone: 'success' },
  FEEDBACK_REPLIED: { label: 'Giảng viên phản hồi', tone: 'info' },
  ANNOUNCEMENT_NEW: { label: 'Thông báo lớp', tone: 'purple' },
  MATERIAL_NEW: { label: 'Tài liệu mới', tone: 'info' },
  SYLLABUS_NEW: { label: 'Đề cương mới', tone: 'info' },
  STUDENT_FEEDBACK: { label: 'Phản hồi từ sinh viên', tone: 'warning' },
  GRADE_UPDATED: { label: 'Điểm được cập nhật', tone: 'success' },
};

export const ATTENDANCE_BAN_THRESHOLD = 7;
export const MAX_ATTENDANCE_WEEK = 20;
export const APPEAL_MAX_LENGTH = 1000;
export const ANNOUNCEMENT_MAX_LENGTH = 2000;
