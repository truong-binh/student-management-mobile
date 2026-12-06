import React, { useMemo } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ScrollView, RefreshControl } from 'react-native';
import {
  Award,
  BookOpen,
  ClipboardList,
  KeyRound,
  LogOut,
  MessageSquareReply,
  Server,
  Users,
} from 'lucide-react-native';
import { useQuery } from '@tanstack/react-query';
import { authApi } from '../../api/auth';
import { AppText } from '../../components/ui/AppText';
import { Avatar } from '../../components/ui/Avatar';
import { Badge } from '../../components/ui/Badge';
import { InfoRow, ListRow, StatTile } from '../../components/ui/Blocks';
import { Card } from '../../components/ui/Card';
import { Divider, SectionHeader } from '../../components/ui/Layout';
import { ErrorState } from '../../components/ui/States';
import { GroupedBarChart } from '../../components/charts/Charts';
import { useLecturerOverview, useStudentOverview } from '../../hooks/overview';
import type { AppStackParamList } from '../../navigation/types';
import { useAuthStore } from '../../store/authStore';
import { colors, spacing } from '../../theme';
import { formatDate } from '../../utils/date';
import { computeGpaReport, gpaRank, shortSemester } from '../../utils/grade';

type Nav = NativeStackNavigationProp<AppStackParamList>;

function StudentAcademic() {
  const navigation = useNavigation<Nav>();
  const overview = useStudentOverview();
  const report = useMemo(() => computeGpaReport(overview.courses, overview.submissions), [overview.courses, overview.submissions]);
  if (overview.error) {
    return <ErrorState error={overview.error} onRetry={overview.refetch} compact />;
  }
  return (
    <>
      <SectionHeader title="Kết quả học tập" subtitle="GPA hệ 4 quy đổi từ điểm các bài tập đã chấm" />
      <View style={styles.tiles}>
        <StatTile
          label="GPA tích lũy"
          value={report.overall === null ? '—' : report.overall.toFixed(2)}
          icon={Award}
          tone="primary"
          hint={gpaRank(report.overall)}
        />
        <StatTile
          label="Tín chỉ tích lũy / tổng"
          value={`${report.accumulatedCredits}/${report.totalCredits}`}
          icon={BookOpen}
          tone="success"
        />
      </View>
      {report.semesters.length ? (
        <Card>
          <AppText variant="h3" style={styles.mb}>
            GPA theo học kỳ
          </AppText>
          <GroupedBarChart
            groups={report.semesters.map(s => ({ label: shortSemester(s.semester), values: { gpa: s.gpa ?? 0 } }))}
            series={[{ key: 'gpa', label: 'GPA (hệ 4)', color: colors.primary }]}
            maxValue={4}
            valueFormatter={v => v.toFixed(2)}
          />
          {report.semesters.map(semester => (
            <View key={semester.semester} style={styles.semester}>
              <View style={styles.rowBetween}>
                <AppText variant="bodyStrong">{semester.semester}</AppText>
                <AppText variant="bodyStrong" color={colors.primary}>
                  {semester.gpa === null ? '—' : semester.gpa.toFixed(2)}
                </AppText>
              </View>
              {semester.courses.map(item => (
                <View key={item.course._id} style={styles.rowBetween}>
                  <AppText variant="caption" secondary style={styles.flex} numberOfLines={1}>
                    {item.course.courseCode} · {item.course.courseName} ({item.course.credits} TC)
                  </AppText>
                  <AppText variant="caption">{item.gpa === null ? 'Chưa có điểm' : item.gpa.toFixed(2)}</AppText>
                </View>
              ))}
            </View>
          ))}
        </Card>
      ) : null}
      <Card padded={false}>
        <ListRow
          icon={ClipboardList}
          title="Bảng điểm bài tập"
          subtitle="Tất cả bài đã chấm, lọc theo lớp"
          onPress={() => navigation.navigate('GradeOverview')}
        />
        <Divider />
        <ListRow
          icon={MessageSquareReply}
          tone="warning"
          title="Phúc khảo của tôi"
          subtitle="Theo dõi yêu cầu phúc khảo và phản hồi của giảng viên"
          onPress={() => navigation.navigate('MyAppeals')}
        />
      </Card>
    </>
  );
}

function LecturerTeaching() {
  const navigation = useNavigation<Nav>();
  const overview = useLecturerOverview();
  if (overview.error) {
    return <ErrorState error={overview.error} onRetry={overview.refetch} compact />;
  }
  const top = [...overview.stats].sort((a, b) => b.graded - a.graded).slice(0, 5);
  return (
    <>
      <SectionHeader title="Thống kê giảng dạy" />
      <View style={styles.tiles}>
        <StatTile label="Lớp học phần" value={overview.courses.length} icon={BookOpen} tone="primary" />
        <StatTile label="Sinh viên" value={overview.totals.students} icon={Users} tone="success" />
      </View>
      <View style={styles.tiles}>
        <StatTile
          label="Bài đã chấm / đã nộp"
          value={`${overview.totals.graded}/${overview.totals.submitted}`}
          icon={ClipboardList}
          tone="info"
        />
        <StatTile
          label="Phúc khảo chờ trả lời"
          value={overview.totals.pendingAppeals}
          icon={MessageSquareReply}
          tone="warning"
          onPress={() => navigation.navigate('LecturerAppeals')}
        />
      </View>
      {top.length ? (
        <Card>
          <AppText variant="h3" style={styles.mb}>
            Số bài đã chấm theo lớp
          </AppText>
          <GroupedBarChart
            groups={top.map(s => ({ label: s.course.courseCode, values: { graded: s.graded } }))}
            series={[{ key: 'graded', label: 'Đã chấm', color: colors.success }]}
          />
        </Card>
      ) : null}
      <Card padded={false}>
        <ListRow
          icon={MessageSquareReply}
          tone="warning"
          title="Phúc khảo của sinh viên"
          subtitle="Xem và trả lời yêu cầu phúc khảo"
          onPress={() => navigation.navigate('LecturerAppeals')}
        />
      </Card>
    </>
  );
}

export function AccountScreen() {
  const navigation = useNavigation<Nav>();
  const user = useAuthStore(s => s.user);
  const signOut = useAuthStore(s => s.signOut);
  const lecturer = user?.role === 'LECTURER';

  const profileQuery = useQuery({
    queryKey: ['profile', user?.id],
    queryFn: () => authApi.getUser(user!.id),
    enabled: !!user?.id,
  });
  const profile = profileQuery.data;

  const confirmSignOut = () => {
    Alert.alert('Đăng xuất?', 'Bạn sẽ cần đăng nhập lại để tiếp tục sử dụng.', [
      { text: 'Hủy', style: 'cancel' },
      { text: 'Đăng xuất', style: 'destructive', onPress: () => signOut() },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={profileQuery.isRefetching}
            onRefresh={() => profileQuery.refetch()}
            colors={[colors.primary]}
            tintColor={colors.primary}
          />
        }>
        <AppText variant="h1">Cá nhân</AppText>
        <Card>
          <View style={styles.profileTop}>
            <Avatar name={profile?.fullName ?? user?.fullName} size={60} />
            <View style={styles.flex}>
              <AppText variant="h2" numberOfLines={2}>
                {profile?.fullName ?? user?.fullName ?? '—'}
              </AppText>
              <AppText variant="caption" secondary numberOfLines={1}>
                {profile?.email ?? user?.email}
              </AppText>
              <View style={styles.badges}>
                <Badge label={lecturer ? 'Giảng viên' : 'Sinh viên'} tone={lecturer ? 'purple' : 'primary'} />
                {profile?.status ? (
                  <Badge
                    label={profile.status === 'ACTIVE' ? 'Đang hoạt động' : 'Chưa kích hoạt'}
                    tone={profile.status === 'ACTIVE' ? 'success' : 'warning'}
                  />
                ) : null}
              </View>
            </View>
          </View>
          <Divider style={styles.divider} />
          <InfoRow label={lecturer ? 'Mã cán bộ' : 'Mã sinh viên'} value={profile?.userCode} />
          {!lecturer ? <InfoRow label="Lớp hành chính" value={profile?.className} /> : null}
          {profile?.birthDate ? <InfoRow label="Ngày sinh" value={formatDate(profile.birthDate)} /> : null}
          {!lecturer && profile?.userCodeYear ? <InfoRow label="Khóa" value={profile.userCodeYear} /> : null}
          {profileQuery.error ? (
            <AppText variant="caption" color={colors.danger}>
              Không tải được hồ sơ: {(profileQuery.error as Error).message}
            </AppText>
          ) : null}
        </Card>

        {lecturer ? <LecturerTeaching /> : <StudentAcademic />}

        <SectionHeader title="Cài đặt" />
        <Card padded={false}>
          <ListRow icon={KeyRound} title="Đổi mật khẩu" onPress={() => navigation.navigate('ChangePassword')} />
          <Divider />
          <ListRow
            icon={Server}
            tone="neutral"
            title="Cấu hình máy chủ"
            subtitle="Địa chỉ API backend"
            onPress={() => navigation.navigate('ServerSettings')}
          />
          <Divider />
          <ListRow icon={LogOut} title="Đăng xuất" danger onPress={confirmSignOut} showChevron={false} />
        </Card>
        <AppText variant="small" muted align="center">
          Student Management Mobile · v1.0.0
        </AppText>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxxl },
  flex: { flex: 1 },
  profileTop: { flexDirection: 'row', gap: spacing.lg, alignItems: 'center' },
  badges: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm, flexWrap: 'wrap' },
  divider: { marginVertical: spacing.md },
  tiles: { flexDirection: 'row', gap: spacing.md },
  mb: { marginBottom: spacing.md },
  semester: { marginTop: spacing.lg, gap: 6 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.md },
});
