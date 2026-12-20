import React from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import {
  createNativeStackNavigator,
  NativeStackNavigationOptions,
  NativeStackNavigationProp,
} from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useQuery } from '@tanstack/react-query';
import { Bell, BookOpen, CalendarDays, House, SquarePen, UserRound } from 'lucide-react-native';
import { RouteProp, useNavigation } from '@react-navigation/native';
import { IconButton } from '../components/ui/Layout';
import { PtitLogo, renderWithBackground } from '../components/ui/Brand';
import { notificationsApi } from '../api/academic';
import { CountDot } from '../components/ui/Badge';
import { NOTIFICATION_POLL_MS } from '../config/env';
import { qk } from '../hooks/queries';
import { useAuthStore } from '../store/authStore';
import { colors } from '../theme';
import { LoginScreen } from '../screens/auth/LoginScreen';
import { RegisterScreen } from '../screens/auth/RegisterScreen';
import { ForgotPasswordScreen, ResetPasswordScreen } from '../screens/auth/PasswordRecoveryScreens';
import { ServerSettingsScreen } from '../screens/shared/ServerSettingsScreen';
import { NotificationsScreen } from '../screens/shared/NotificationsScreen';
import { AccountScreen } from '../screens/shared/AccountScreen';
import { ChangePasswordScreen } from '../screens/shared/ChangePasswordScreen';
import { CoursesScreen } from '../screens/shared/CoursesScreen';
import { ScheduleScreen } from '../screens/shared/ScheduleScreen';
import { AnnouncementsScreen } from '../screens/shared/AnnouncementsScreen';
import { StudentHomeScreen } from '../screens/student/StudentHomeScreen';
import { StudentCourseScreen } from '../screens/student/StudentCourseScreen';
import { AssignmentSubmitScreen } from '../screens/student/AssignmentSubmitScreen';
import { AssignmentResultScreen } from '../screens/student/AssignmentResultScreen';
import { GradeAppealScreen } from '../screens/student/GradeAppealScreen';
import { MyAppealsScreen } from '../screens/student/MyAppealsScreen';
import { UpcomingDeadlinesScreen } from '../screens/student/UpcomingDeadlinesScreen';
import { GradeOverviewScreen } from '../screens/student/GradeOverviewScreen';
import { LecturerHomeScreen } from '../screens/lecturer/LecturerHomeScreen';
import { LecturerCourseScreen } from '../screens/lecturer/LecturerCourseScreen';
import { CourseFormScreen } from '../screens/lecturer/CourseFormScreen';
import { AssignmentFormScreen } from '../screens/lecturer/AssignmentFormScreen';
import { AssignmentManageScreen } from '../screens/lecturer/AssignmentManageScreen';
import { SubmissionReviewScreen } from '../screens/lecturer/SubmissionReviewScreen';
import { FilePreviewDownloadButton, FilePreviewScreen } from '../screens/shared/FilePreviewScreen';
import { LecturerAppealsScreen } from '../screens/lecturer/LecturerAppealsScreen';
import { GradeConfigScreen } from '../screens/lecturer/GradeConfigScreen';
import { StudentGradeScreen } from '../screens/lecturer/StudentGradeScreen';
import type { AppStackParamList, AuthStackParamList, MainTabParamList } from './types';

const AuthStack = createNativeStackNavigator<AuthStackParamList>();
const AppStack = createNativeStackNavigator<AppStackParamList>();
const Tabs = createBottomTabNavigator<MainTabParamList>();

export const stackScreenOptions: NativeStackNavigationOptions = {
  headerTintColor: colors.text,
  headerTitleStyle: { fontWeight: '700', fontSize: 17 },
  headerShadowVisible: false,
  headerStyle: { backgroundColor: colors.background },
  headerBackButtonDisplayMode: 'minimal',
  contentStyle: { backgroundColor: colors.background },
  animation: 'slide_from_right',
};

function useUnreadCount(enabled: boolean) {
  return useQuery({
    queryKey: qk.unread,
    queryFn: async () => (await notificationsApi.list({ page: 1, limit: 1 })).unreadCount,
    refetchInterval: NOTIFICATION_POLL_MS,
    enabled,
  });
}

type TabIconProps = { color: string; size: number };

const homeIcon = ({ color, size }: TabIconProps) => <House color={color} size={size - 2} />;
const coursesIcon = ({ color, size }: TabIconProps) => <BookOpen color={color} size={size - 2} />;
const scheduleIcon = ({ color, size }: TabIconProps) => <CalendarDays color={color} size={size - 2} />;
const accountIcon = ({ color, size }: TabIconProps) => <UserRound color={color} size={size - 2} />;

/** Chuông + số thông báo chưa đọc (đọc chung cache với MainTabs, polling 30 giây). */
function NotificationTabIcon({ color, size }: TabIconProps) {
  const { data: unread = 0 } = useUnreadCount(true);
  return (
    <View>
      <Bell color={color} size={size - 2} />
      <View style={styles.badge}>
        <CountDot count={unread} />
      </View>
    </View>
  );
}
const notificationsIcon = (props: TabIconProps) => <NotificationTabIcon {...props} />;

function MainTabs() {
  const user = useAuthStore(s => s.user);
  const lecturer = user?.role === 'LECTURER';
  const { data: unread = 0 } = useUnreadCount(!!user);
  return (
    <Tabs.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        tabBarStyle: { borderTopColor: colors.border, backgroundColor: colors.surface },
        // Trong suốt để thấy ảnh nền của màn chứa tab
        sceneStyle: { backgroundColor: 'transparent' },
      }}>
      <Tabs.Screen
        name="Home"
        component={lecturer ? LecturerHomeScreen : StudentHomeScreen}
        options={{ title: 'Tổng quan', tabBarIcon: homeIcon }}
      />
      <Tabs.Screen name="Courses" component={CoursesScreen} options={{ title: 'Lớp học', tabBarIcon: coursesIcon }} />
      <Tabs.Screen name="Schedule" component={ScheduleScreen} options={{ title: 'Lịch', tabBarIcon: scheduleIcon }} />
      <Tabs.Screen
        name="Notifications"
        component={NotificationsScreen}
        options={{
          title: 'Thông báo',
          tabBarIcon: notificationsIcon,
          tabBarAccessibilityLabel: unread ? `Thông báo, ${unread} chưa đọc` : 'Thông báo',
        }}
      />
      <Tabs.Screen name="Account" component={AccountScreen} options={{ title: 'Cá nhân', tabBarIcon: accountIcon }} />
    </Tabs.Navigator>
  );
}

function EditCourseButton({ courseId }: { courseId: string }) {
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  return (
    <IconButton icon={SquarePen} label="Sửa thông tin lớp" onPress={() => navigation.navigate('CourseForm', { courseId })} />
  );
}

const filePreviewOptions = ({ route }: { route: RouteProp<AppStackParamList, 'FilePreview'> }) => ({
  title: route.params.name,
  headerRight: () => <FilePreviewDownloadButton url={route.params.url} />,
});

const lecturerCourseOptions = ({ route }: { route: RouteProp<AppStackParamList, 'LecturerCourse'> }) => ({
  title: 'Lớp học phần',
  headerRight: () => <EditCourseButton courseId={route.params.courseId} />,
});

function AppNavigator() {
  const lecturer = useAuthStore(s => s.user?.role === 'LECTURER');
  return (
    <AppStack.Navigator screenOptions={stackScreenOptions} screenLayout={renderWithBackground}>
      <AppStack.Screen name="Tabs" component={MainTabs} options={{ headerShown: false }} />
      <AppStack.Screen name="Announcements" component={AnnouncementsScreen} options={{ title: 'Thông báo lớp' }} />
      <AppStack.Screen name="ChangePassword" component={ChangePasswordScreen} options={{ title: 'Đổi mật khẩu' }} />
      <AppStack.Screen name="ServerSettings" component={ServerSettingsScreen} options={{ title: 'Cấu hình máy chủ' }} />
      <AppStack.Screen name="FilePreview" component={FilePreviewScreen} options={filePreviewOptions} />
      {lecturer ? (
        <AppStack.Group>
          <AppStack.Screen name="LecturerCourse" component={LecturerCourseScreen} options={lecturerCourseOptions} />
          <AppStack.Screen name="CourseForm" component={CourseFormScreen} options={{ title: 'Lớp học phần' }} />
          <AppStack.Screen name="AssignmentForm" component={AssignmentFormScreen} options={{ title: 'Bài tập' }} />
          <AppStack.Screen name="AssignmentManage" component={AssignmentManageScreen} options={{ title: 'Chi tiết bài tập' }} />
          <AppStack.Screen name="SubmissionReview" component={SubmissionReviewScreen} options={{ title: 'Chấm bài' }} />
          <AppStack.Screen name="LecturerAppeals" component={LecturerAppealsScreen} options={{ title: 'Phúc khảo' }} />
          <AppStack.Screen name="GradeConfig" component={GradeConfigScreen} options={{ title: 'Cấu trúc điểm' }} />
          <AppStack.Screen name="StudentGrade" component={StudentGradeScreen} options={{ title: 'Bảng điểm sinh viên' }} />
        </AppStack.Group>
      ) : (
        <AppStack.Group>
          <AppStack.Screen name="StudentCourse" component={StudentCourseScreen} options={{ title: 'Lớp học' }} />
          <AppStack.Screen name="AssignmentSubmit" component={AssignmentSubmitScreen} options={{ title: 'Nộp bài' }} />
          <AppStack.Screen name="AssignmentResult" component={AssignmentResultScreen} options={{ title: 'Kết quả' }} />
          <AppStack.Screen name="GradeAppeal" component={GradeAppealScreen} options={{ title: 'Phúc khảo điểm' }} />
          <AppStack.Screen name="MyAppeals" component={MyAppealsScreen} options={{ title: 'Phúc khảo của tôi' }} />
          <AppStack.Screen name="UpcomingDeadlines" component={UpcomingDeadlinesScreen} options={{ title: 'Hạn nộp sắp tới' }} />
          <AppStack.Screen name="GradeOverview" component={GradeOverviewScreen} options={{ title: 'Bảng điểm bài tập' }} />
        </AppStack.Group>
      )}
    </AppStack.Navigator>
  );
}

function AuthNavigator() {
  return (
    <AuthStack.Navigator screenOptions={stackScreenOptions} screenLayout={renderWithBackground}>
      <AuthStack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
      <AuthStack.Screen name="Register" component={RegisterScreen} options={{ headerShown: false }} />
      <AuthStack.Screen name="ForgotPassword" component={ForgotPasswordScreen} options={{ headerShown: false }} />
      <AuthStack.Screen name="ResetPassword" component={ResetPasswordScreen} options={{ headerShown: false }} />
      <AuthStack.Screen name="ServerSettings" component={ServerSettingsScreen} options={{ title: 'Cấu hình máy chủ' }} />
    </AuthStack.Navigator>
  );
}

export function RootNavigator() {
  const status = useAuthStore(s => s.status);
  if (status === 'loading') {
    return (
      <View style={styles.splash}>
        <PtitLogo height={110} />
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }
  return status === 'signedIn' ? <AppNavigator /> : <AuthNavigator />;
}

const styles = StyleSheet.create({
  badge: { position: 'absolute', top: -6, right: -12 },
  splash: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 28, backgroundColor: colors.surface },
});
