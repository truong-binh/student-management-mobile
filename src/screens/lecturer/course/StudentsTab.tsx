import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, Download, FileSpreadsheet, IdCard, Trash2, UserMinus, UserPlus, Users } from 'lucide-react-native';
import { coursesApi } from '../../../api/courses';
import { FilePickerField } from '../../../components/FileViews';
import { AppText } from '../../../components/ui/AppText';
import { Avatar } from '../../../components/ui/Avatar';
import { Callout } from '../../../components/ui/Blocks';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { SearchBar } from '../../../components/ui/Controls';
import { Divider, IconButton } from '../../../components/ui/Layout';
import { Sheet } from '../../../components/ui/Sheet';
import { EmptyState, ErrorState, ListSkeleton } from '../../../components/ui/States';
import { TextField } from '../../../components/ui/TextField';
import { qk } from '../../../hooks/queries';
import { downloadAuthorizedFile } from '../../../services/files';
import { colors, spacing } from '../../../theme';
import type { Enrollment, PickedFile, StudentImportResult } from '../../../types/models';
import { formatDate } from '../../../utils/date';
import { FILE_RULES, sanitizeFileName } from '../../../utils/file';
import { toast } from '../../../utils/toast';
import { USER_CODE_REGEX } from '../../../validators';
import { dialog } from '../../../components/ui/Dialogs';

const PAGE_SIZE = 20;

function useDebounced<T>(value: T, delay = 400) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

export function LecturerStudentsTab({ courseId, courseCode }: { courseId: string; courseCode: string }) {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const debounced = useDebounced(search.trim());
  const [sheet, setSheet] = useState<'none' | 'add' | 'import'>('none');
  const [userCode, setUserCode] = useState('');
  const [codeError, setCodeError] = useState<string | undefined>();
  const [excel, setExcel] = useState<PickedFile[]>([]);
  const [importResult, setImportResult] = useState<StudentImportResult | null>(null);
  const [exporting, setExporting] = useState(false);

  useEffect(() => setPage(1), [debounced]);

  const query = useQuery({
    queryKey: [...qk.students(courseId), page, debounced],
    queryFn: () => coursesApi.students(courseId, { page, limit: PAGE_SIZE, search: debounced || undefined }),
    placeholderData: keepPreviousData,
  });
  const items = query.data?.items ?? [];
  const pagination = query.data?.pagination;

  const invalidate = () => queryClient.invalidateQueries({ queryKey: qk.students(courseId) });

  const add = useMutation({
    mutationFn: (code: string) => coursesApi.addStudent(courseId, code),
    onSuccess: () => {
      toast.success('Thêm sinh viên thành công');
      setUserCode('');
      setSheet('none');
      invalidate();
    },
    onError: e => toast.error(e, 'Không thêm được sinh viên'),
  });

  const remove = useMutation({
    mutationFn: (studentId: string) => coursesApi.removeStudent(courseId, studentId),
    onSuccess: () => {
      toast.success('Đã xóa sinh viên khỏi lớp');
      invalidate();
    },
    onError: e => toast.error(e, 'Xóa sinh viên thất bại'),
  });

  const importExcel = useMutation({
    mutationFn: () => coursesApi.importStudentsExcel(courseId, excel[0]),
    onSuccess: res => {
      setImportResult(res.data);
      setExcel([]);
      toast.success(res.message || 'Import sinh viên từ Excel thành công');
      invalidate();
    },
    onError: e => toast.error(e, 'Import thất bại'),
  });

  const submitAdd = () => {
    const code = userCode.trim().toUpperCase();
    if (!code) {
      setCodeError('Vui lòng nhập mã sinh viên');
      return;
    }
    if (!USER_CODE_REGEX.test(code)) {
      setCodeError('Mã sinh viên không đúng định dạng (VD: B23DCCN001)');
      return;
    }
    setCodeError(undefined);
    add.mutate(code);
  };

  const exportExcel = async () => {
    setExporting(true);
    try {
      await downloadAuthorizedFile(
        coursesApi.exportStudentsPath(courseId),
        `${sanitizeFileName(`DanhSachSinhVien_${courseCode}`)}.xlsx`,
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      );
      toast.success('Đã xuất danh sách sinh viên');
    } catch (e) {
      toast.error(e, 'Xuất Excel thất bại');
    } finally {
      setExporting(false);
    }
  };

  const confirmRemove = (e: Enrollment) => {
    dialog.confirm({
      title: 'Xóa sinh viên khỏi lớp?',
      message: `${e.student.fullName ?? ''} (${e.student.userCode ?? ''})`,
      icon: UserMinus,
      destructive: true,
      onConfirm: () => remove.mutate(e.student._id),
    });
  };

  return (
    <View style={styles.root}>
      <View style={styles.actions}>
        <Button title="Thêm SV" icon={UserPlus} size="sm" onPress={() => setSheet('add')} style={styles.flex} />
        <Button
          title="Import"
          icon={FileSpreadsheet}
          size="sm"
          variant="outline"
          onPress={() => {
            setImportResult(null);
            setSheet('import');
          }}
          style={styles.flex}
        />
        <Button title="Xuất" icon={Download} size="sm" variant="outline" loading={exporting} onPress={exportExcel} style={styles.flex} />
      </View>
      <SearchBar value={search} onChangeText={setSearch} placeholder="Tìm theo tên, mã SV, email" />
      <AppText variant="caption" secondary>
        {pagination ? `${pagination.total} sinh viên` : ' '}
      </AppText>

      {query.isLoading ? (
        <ListSkeleton rows={5} />
      ) : query.error ? (
        <ErrorState error={query.error} onRetry={() => query.refetch()} compact />
      ) : items.length === 0 ? (
        <EmptyState
          compact
          icon={Users}
          title={debounced ? 'Không tìm thấy sinh viên' : 'Lớp chưa có sinh viên'}
          description={debounced ? 'Thử từ khóa khác.' : 'Thêm theo mã sinh viên hoặc import từ file Excel.'}
        />
      ) : (
        <Card padded={false}>
          {items.map((e, index) => (
            <View key={e.id}>
              {index > 0 ? <Divider /> : null}
              <View style={styles.row}>
                <AppText variant="small" muted style={styles.index}>
                  {(page - 1) * PAGE_SIZE + index + 1}
                </AppText>
                <Avatar name={e.student.fullName} size={36} />
                <View style={styles.flex}>
                  <AppText variant="bodyStrong" numberOfLines={1}>
                    {e.student.fullName ?? '—'}
                  </AppText>
                  <AppText variant="caption" secondary numberOfLines={1}>
                    {e.student.userCode} · {e.student.className ?? '—'}
                  </AppText>
                  <AppText variant="small" muted numberOfLines={1}>
                    {e.student.email} · vào lớp {formatDate(e.joinedAt)}
                  </AppText>
                </View>
                <IconButton icon={Trash2} label={`Xóa ${e.student.fullName ?? 'sinh viên'}`} color={colors.danger} onPress={() => confirmRemove(e)} />
              </View>
            </View>
          ))}
        </Card>
      )}

      {pagination && pagination.totalPages > 1 ? (
        <View style={styles.pager}>
          <IconButton icon={ChevronLeft} label="Trang trước" disabled={page <= 1} onPress={() => setPage(p => p - 1)} />
          <AppText variant="captionStrong">
            Trang {pagination.page}/{pagination.totalPages}
          </AppText>
          <IconButton
            icon={ChevronRight}
            label="Trang sau"
            disabled={page >= pagination.totalPages}
            onPress={() => setPage(p => p + 1)}
          />
        </View>
      ) : null}

      <Sheet
        visible={sheet === 'add'}
        onClose={() => setSheet('none')}
        title="Thêm sinh viên"
        subtitle="Sinh viên phải có tài khoản trên hệ thống"
        footer={<Button title="Thêm vào lớp" icon={UserPlus} fullWidth loading={add.isPending} onPress={submitAdd} />}>
        <TextField
          label="Mã sinh viên"
          icon={IdCard}
          value={userCode}
          onChangeText={t => {
            setUserCode(t);
            setCodeError(undefined);
          }}
          error={codeError}
          placeholder="B23DCCN001"
          autoCapitalize="characters"
          autoCorrect={false}
          autoFocus
          onSubmitEditing={submitAdd}
          returnKeyType="done"
        />
      </Sheet>

      <Sheet
        visible={sheet === 'import'}
        onClose={() => !importExcel.isPending && setSheet('none')}
        dismissable={!importExcel.isPending}
        title="Import sinh viên từ Excel"
        subtitle={'File .xlsx/.xls ≤ 5MB, có cột "Mã người học" (VD: B23DCCN001)'}
        footer={
          importResult ? (
            <Button title="Xong" fullWidth onPress={() => setSheet('none')} />
          ) : (
            <Button
              title="Import"
              icon={FileSpreadsheet}
              fullWidth
              loading={importExcel.isPending}
              disabled={!excel.length}
              onPress={() => importExcel.mutate()}
            />
          )
        }>
        {importResult ? (
          <Callout tone={importResult.notFoundUsers.length || importResult.errors.length ? 'warning' : 'success'} title="Kết quả import">
            {`Trong file: ${importResult.totalInFile} · Tìm thấy: ${importResult.totalFound}\nĐã thêm: ${importResult.importedCount} · Bỏ qua (đã có trong lớp): ${importResult.skippedCount}`}
            {importResult.notFoundUsers.length ? `\nKhông tìm thấy: ${importResult.notFoundUsers.slice(0, 20).join(', ')}` : ''}
            {importResult.errors.length ? `\nLỗi: ${importResult.errors.slice(0, 5).join('; ')}` : ''}
          </Callout>
        ) : (
          <FilePickerField files={excel} onChange={setExcel} rule={FILE_RULES.studentExcel} kind="excel" label="Chọn file Excel" />
        )}
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.md },
  flex: { flex: 1 },
  actions: { flexDirection: 'row', gap: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md, paddingLeft: spacing.md, paddingRight: spacing.xs },
  index: { width: 22, textAlign: 'center' },
  pager: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: spacing.lg },
});
