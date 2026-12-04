/**
 * Kiểu dữ liệu ánh xạ đúng theo Mongoose schema của backend
 * (student-management-back-end, nhánh develop, thư mục src/models).
 */

export type Role = 'STUDENT' | 'LECTURER';

/** User trả về sau đăng nhập (`loginService`): chỉ có `id`, không có `_id`. */
export interface AuthUser {
  id: string;
  email: string;
  fullName?: string;
  role: Role;
}

export interface User {
  _id: string;
  userCode: string;
  email: string;
  fullName?: string;
  className?: string;
  birthDate?: string | null;
  userCodeYear?: string;
  role: Role;
  status: 'ACTIVE' | 'INACTIVE';
  emailVerified?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

/** User đã populate một phần (VD `lecturerId`, `student`). */
export interface UserRef {
  _id?: string;
  fullName?: string;
  email?: string;
  userCode?: string;
  className?: string;
  birthDate?: string | null;
  status?: 'ACTIVE' | 'INACTIVE';
}

export type GradeComponentType = 'ATTENDANCE' | 'ASSIGNMENT' | 'MIDTERM' | 'FINAL_EXAM' | 'OTHER';

export interface GradeComponent {
  _id?: string;
  name: string;
  weight: number;
  type: GradeComponentType;
  isMandatory: boolean;
}

export interface Course {
  _id: string;
  courseCode: string;
  courseName: string;
  semester?: string;
  credits: number;
  description?: string;
  lecturerId?: UserRef | string | null;
  gradeComponents?: GradeComponent[];
  createdAt?: string;
  updatedAt?: string;
}

export interface CoursePagination {
  totalItems: number;
  currentPage: number;
  itemsPerPage: number;
  totalPages: number;
}

export interface CourseList {
  items: Course[];
  pagination: CoursePagination;
}

export interface Enrollment {
  id: string;
  courseId: string;
  student: UserRef & { _id: string };
  joinedAt: string;
}

export interface EnrollmentPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface Assignment {
  _id: string;
  courseId: string | Course;
  title: string;
  description?: string;
  fileUrl?: string;
  dueDate: string;
  maxScore: number;
  createdAt?: string;
  updatedAt?: string;
  /** Do backend tính thêm: "HH:mm - DD/MM/YYYY". */
  dueDateFormatted?: string;
  /** Do backend tính thêm: "Đang mở" | "Quá hạn". */
  status?: string;
  courseName?: string | null;
}

export interface CourseAssignments {
  courseName: string;
  assignments: Assignment[];
}

export type SubmissionStatus = 'NOT_SUBMITTED' | 'SUBMITTED' | 'LATE' | 'GRADED';
export type FeedbackStatus = 'NONE' | 'PENDING' | 'RESOLVED';

export interface SubmissionFile {
  fileUrl: string;
  fileName?: string;
}

export interface AIErrorItem {
  location?: string;
  line?: number;
  snippet?: string;
  issue?: string;
  suggestion?: string;
}

export interface AIFeedbackData {
  summary?: string;
  strengths?: string[];
  errors?: AIErrorItem[];
  feedback?: string;
}

export interface Submission {
  _id: string;
  assignment: string | Assignment;
  student: string | (UserRef & { _id: string });
  files?: SubmissionFile[];
  fileUrl?: string;
  fileName?: string;
  submittedAt?: string;
  status: SubmissionStatus;
  score?: number | null;
  aiFeedback?: string | null;
  aiFeedbackData?: AIFeedbackData | null;
  gradedAt?: string;
  studentFeedback?: { content?: string; submittedAt?: string } | null;
  lecturerReply?: { content?: string; repliedAt?: string } | null;
  feedbackStatus?: FeedbackStatus;
  createdAt?: string;
  updatedAt?: string;
}

export interface Announcement {
  _id: string;
  courseId: string;
  content: string;
  createdBy?: string | { _id?: string; name?: string; fullName?: string };
  createdAt: string;
  updatedAt?: string;
}

export interface Material {
  _id: string;
  courseId: string;
  title: string;
  fileUrl: string;
  publicId?: string;
  type: string;
  createdAt: string;
  updatedAt?: string;
}

export interface Syllabus {
  _id: string;
  courseId: string | Course;
  title: string;
  fileUrl: string;
  publicId?: string;
  version: number;
  createdAt?: string;
  updatedAt?: string;
}

export type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'EXCUSED' | 'LATE';

export interface AttendanceRecord {
  _id: string;
  course: string;
  student: string | (UserRef & { _id: string });
  status: AttendanceStatus;
  weekNumber: number;
  sessionDate?: string | null;
  recordedAt?: string;
}

export interface AttendanceSummary {
  total: number;
  present: number;
  excused: number;
  absent: number;
  late: number;
}

export interface MyAttendance {
  summary: AttendanceSummary;
  records: AttendanceRecord[];
}

export interface AttendanceImportResult {
  total: number;
  created: number;
  updated: number;
  errors: string[];
}

export type NotificationType =
  | 'ASSIGNMENT_NEW'
  | 'ASSIGNMENT_DEADLINE'
  | 'STUDENT_FEEDBACK'
  | 'SUBMISSION_GRADED'
  | 'FEEDBACK_REPLIED'
  | 'ANNOUNCEMENT_NEW'
  | 'MATERIAL_NEW'
  | 'SYLLABUS_NEW'
  | 'GRADE_UPDATED';

export interface AppNotification {
  _id: string;
  type: NotificationType;
  title: string;
  message: string;
  metadata?: { courseId?: string; assignmentId?: string; submissionId?: string };
  isRead: boolean;
  createdAt: string;
}

export interface NotificationPage {
  notifications: AppNotification[];
  unreadCount: number;
  pagination: { page: number; limit: number; total: number; totalPages: number };
}

export interface FinalGradeComponent {
  componentId: string;
  name: string;
  type: GradeComponentType;
  weight: number;
  score: number | null;
}

export interface FinalGradeResult {
  status: 'COMPLETED' | 'INCOMPLETE';
  finalScore?: number;
  message?: string;
  student?: UserRef;
  components: FinalGradeComponent[];
}

export interface StudentGrade {
  _id: string;
  course: string;
  student: string;
  componentScores: { componentId: string; score: number | null; name?: string }[];
  finalExamScore: number | null;
  isLocked: boolean;
  isExported: boolean;
}

export interface StudentImportResult {
  totalInFile: number;
  totalFound: number;
  importedCount: number;
  skippedCount: number;
  notFoundUsers: string[];
  errors: string[];
}

/** File người dùng chọn để upload (từ document picker). */
export interface PickedFile {
  uri: string;
  name: string;
  type: string;
  size?: number | null;
}
