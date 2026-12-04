import type { NavigatorScreenParams } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
  ForgotPassword: undefined;
  ResetPassword: { token?: string } | undefined;
  ServerSettings: undefined;
};

export type MainTabParamList = {
  Home: undefined;
  Courses: undefined;
  Schedule: undefined;
  Notifications: undefined;
  Account: undefined;
};

export type StudentCourseTab = 'overview' | 'assignments' | 'attendance' | 'grades';
export type LecturerCourseTab = 'overview' | 'students' | 'attendance' | 'assignments' | 'grades';

export type AppStackParamList = {
  Tabs: NavigatorScreenParams<MainTabParamList> | undefined;
  // Dùng chung
  Announcements: { courseId: string };
  ChangePassword: undefined;
  ServerSettings: undefined;
  // Sinh viên
  StudentCourse: { courseId: string; tab?: StudentCourseTab };
  AssignmentSubmit: { courseId: string; assignmentId: string };
  AssignmentResult: { courseId: string; assignmentId: string };
  GradeAppeal: { courseId: string; assignmentId: string };
  MyAppeals: undefined;
  UpcomingDeadlines: undefined;
  GradeOverview: undefined;
  // Giảng viên
  LecturerCourse: { courseId: string; tab?: LecturerCourseTab };
  CourseForm: { courseId?: string } | undefined;
  AssignmentForm: { courseId: string; assignmentId?: string };
  AssignmentManage: { courseId: string; assignmentId: string };
  SubmissionReview: { submissionId: string };
  LecturerAppeals: undefined;
  GradeConfig: { courseId: string };
  StudentGrade: { courseId: string; studentId: string; studentName?: string; userCode?: string };
};

export type AuthScreenProps<T extends keyof AuthStackParamList> = NativeStackScreenProps<AuthStackParamList, T>;
export type AppScreenProps<T extends keyof AppStackParamList> = NativeStackScreenProps<AppStackParamList, T>;

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace ReactNavigation {
    interface RootParamList extends AppStackParamList {}
  }
}
