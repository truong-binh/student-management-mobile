import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarCheck, FileSpreadsheet, Info } from 'lucide-react-native';
import { attendanceApi } from '../../../api/academic';
import { FilePickerField } from '../../../components/FileViews';
import { AppText } from '../../../components/ui/AppText';
import { Badge } from '../../../components/ui/Badge';
import { Callout } from '../../../components/ui/Blocks';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { ChipGroup, SearchBar } from '../../../components/ui/Controls';
import { Divider } from '../../../components/ui/Layout';
import { Sheet } from '../../../components/ui/Sheet';
import { EmptyState, ErrorState, ListSkeleton } from '../../../components/ui/States';
import { ATTENDANCE_LABELS, MAX_ATTENDANCE_WEEK } from '../../../constants';
import { qk } from '../../../hooks/queries';
import { spacing, toneColors } from '../../../theme';
import type { AttendanceImportResult, AttendanceStatus, PickedFile } from '../../../types/models';
import { formatDate } from '../../../utils/date';
import { normalizeSearch } from '../../../utils/text';
import { asObject } from '../../../utils/entity';
import { FILE_RULES } from '../../../utils/file';
import { toast } from '../../../utils/toast';

const WEEKS = Array.from({ length: MAX_ATTENDANCE_WEEK }, (_, i) => i + 1);
const STATUSES: AttendanceStatus[] = ['PRESENT', 'LATE', 'EXCUSED', 'ABSENT'];

export function LecturerAttendanceTab({ courseId }: { courseId: string }) {
  const queryClient = useQueryClient();
  const [week, setWeek] = useState(1);
  const [sheet, setSheet] = useState(false);
  const [file, setFile] = useState<PickedFile[]>([]);
  const [result, setResult] = useState<AttendanceImportResult | null>(null);

  const query = useQuery({
    queryKey: qk.attendance(courseId, week),
    queryFn: () => attendanceApi.byCourse(courseId, week),
  });
  const records = useMemo(
    () =>
      [...(query.data ?? [])].sort((a, b) =>
        String(asObject<{ userCode?: string }>(a.student)?.userCode ?? '').localeCompare(
          String(asObject<{ userCode?: string }>(b.student)?.userCode ?? ''),
        ),
      ),
    [query.data],
  );
  // Tìm sinh viên theo tên / mã / lớp như bản Web
  const [keyword, setKeyword] = useState('');
  const visible = useMemo(() => {
    const q = normalizeSearch(keyword.trim());
    if (!q) {
      return records;
    }
    return records.filter(r => {
      const st = asObject<{ fullName?: string; userCode?: string; className?: string }>(r.student);
      return normalizeSearch(`${st?.fullName ?? ''} ${st?.userCode ?? ''} ${st?.className ?? ''}`).includes(q);
    });
  }, [records, keyword]);
  const counts = useMemo(() => {
    const c: Record<AttendanceStatus, number> = { PRESENT: 0, LATE: 0, EXCUSED: 0, ABSENT: 0 };
    records.forEach(r => (c[r.status] += 1));
    return c;
  }, [records]);

  const importExcel = useMutation({
    mutationFn: () => attendanceApi.importExcel(courseId, file[0]),
    onSuccess: res => {
      setResult(res.data);
      setFile([]);
      toast.success(res.message || 'Import điểm danh hoàn tất');
      queryClient.invalidateQueries({ queryKey: ['course', courseId, 'attendance'] });
    },
    onError: e => toast.error(e, 'Lỗi khi import file Excel'),
  });

  return (
    <View style={styles.root}>
      <Button
        title="Import điểm danh từ Excel"
        icon={FileSpreadsheet}
        variant="outline"
        onPress={() => {
          setResult(null);
          setSheet(true);
        }}
      />
      <View>
        <AppText variant="captionStrong" style={styles.label}>
          Tuần học
        </AppText>
        <ChipGroup
          value={String(week)}
          onChange={v => setWeek(Number(v))}
          options={WEEKS.map(w => ({ value: String(w), label: `Tuần ${w}` }))}
        />
      </View>

      {records.length ? (
        <View style={styles.summary}>
          {STATUSES.map(s => (
            <View key={s} style={[styles.pill, { backgroundColor: toneColors[ATTENDANCE_LABELS[s].tone].bg }]}>
              <AppText variant="h3" color={toneColors[ATTENDANCE_LABELS[s].tone].fg}>
                {counts[s]}
              </AppText>
              <AppText variant="small" color={toneColors[ATTENDANCE_LABELS[s].tone].fg}>
                {ATTENDANCE_LABELS[s].label}
              </AppText>
            </View>
          ))}
        </View>
      ) : null}

      {query.isLoading ? (
        <ListSkeleton rows={5} />
      ) : query.error ? (
        <ErrorState error={query.error} onRetry={() => query.refetch()} compact />
      ) : records.length === 0 ? (
        <EmptyState
          compact
          icon={CalendarCheck}
          title={`Chưa có dữ liệu tuần ${week}`}
          description="Import file điểm danh Excel (mẫu của nhà trường) để cập nhật."
        />
      ) : (
        <>
          <SearchBar value={keyword} onChangeText={setKeyword} placeholder="Tìm theo tên, mã SV, lớp" />
          {visible.length === 0 ? (
            <EmptyState compact title="Không tìm thấy sinh viên" description="Thử từ khóa khác." />
          ) : null}
          <Card padded={false}>
            {visible.map((r, index) => {
              const student = asObject<{ fullName?: string; userCode?: string; className?: string }>(r.student);
              const meta = ATTENDANCE_LABELS[r.status];
              return (
                <View key={r._id}>
                  {index > 0 ? <Divider /> : null}
                  <View style={styles.row}>
                    <View style={styles.flex}>
                      <AppText variant="bodyStrong" numberOfLines={1}>
                        {student?.fullName ?? '—'}
                      </AppText>
                      <AppText variant="caption" secondary>
                        {student?.userCode ?? ''}
                        {student?.className ? ` · ${student.className}` : ''}
                        {r.sessionDate ? ` · ${formatDate(r.sessionDate)}` : ''}
                      </AppText>
                    </View>
                    <Badge label={meta.label} tone={meta.tone} />
                  </View>
                </View>
              );
            })}
          </Card>
        </>
      )}

      <Sheet
        visible={sheet}
        onClose={() => !importExcel.isPending && setSheet(false)}
        dismissable={!importExcel.isPending}
        title="Import điểm danh"
        subtitle="File Excel ≤ 10MB theo mẫu điểm danh của trường"
        footer={
          result ? (
            <Button title="Xong" fullWidth onPress={() => setSheet(false)} />
          ) : (
            <Button
              title="Import"
              icon={FileSpreadsheet}
              fullWidth
              loading={importExcel.isPending}
              disabled={!file.length}
              onPress={() => importExcel.mutate()}
            />
          )
        }
      >
        {result ? (
          <Callout tone={result.errors.length ? 'warning' : 'success'} title="Import điểm danh hoàn tất">
            {`Tổng bản ghi: ${result.total} · Tạo mới: ${result.created} · Cập nhật: ${result.updated}`}
            {result.errors.length
              ? `\n${result.errors.length} lỗi, ví dụ: ${result.errors.slice(0, 3).join('; ')}`
              : ''}
          </Callout>
        ) : (
          <>
            <Callout tone="info" icon={Info}>
              Mã trạng thái: CM = có mặt, P/CP = nghỉ có phép, KP = vắng, MS = đi muộn/về sớm. Mỗi cột ngày là một tuần
              theo thứ tự.
            </Callout>
            <FilePickerField
              files={file}
              onChange={setFile}
              rule={FILE_RULES.attendanceExcel}
              kind="excel"
              label="Chọn file Excel"
            />
          </>
        )}
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.md },
  flex: { flex: 1 },
  label: { marginBottom: spacing.xs },
  summary: { flexDirection: 'row', gap: spacing.sm },
  pill: { flex: 1, alignItems: 'center', paddingVertical: spacing.sm, borderRadius: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.lg },
});
