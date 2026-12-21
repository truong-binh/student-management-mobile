import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { FilePlus2, FileUp, Megaphone, Pencil, Trash2, Upload } from 'lucide-react-native';
import { coursesApi } from '../../../api/courses';
import { AnnouncementPreview, MaterialsBlock, SyllabusBlock, useCourseResources } from '../../../components/course/CourseResources';
import { FilePickerField } from '../../../components/FileViews';
import { Button } from '../../../components/ui/Button';
import { Sheet } from '../../../components/ui/Sheet';
import { TextField } from '../../../components/ui/TextField';
import { qk } from '../../../hooks/queries';
import type { AppStackParamList } from '../../../navigation/types';
import { spacing } from '../../../theme';
import type { Material, PickedFile } from '../../../types/models';
import { FILE_RULES } from '../../../utils/file';
import { toast } from '../../../utils/toast';
import { dialog } from '../../../components/ui/Dialogs';

type SheetState =
  | { kind: 'none' }
  | { kind: 'material' }
  | { kind: 'syllabus'; replace: boolean }
  | { kind: 'rename'; material: Material };

export function LecturerOverviewTab({ courseId }: { courseId: string }) {
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const queryClient = useQueryClient();
  const resources = useCourseResources(courseId);
  const [sheet, setSheet] = useState<SheetState>({ kind: 'none' });
  const [files, setFiles] = useState<PickedFile[]>([]);
  const [title, setTitle] = useState('');

  const close = () => {
    setSheet({ kind: 'none' });
    setFiles([]);
    setTitle('');
  };

  const uploadMaterials = useMutation({
    mutationFn: () => coursesApi.uploadMaterials(courseId, files, title),
    onSuccess: () => {
      toast.success('Đã tải tài liệu lên', 'Sinh viên trong lớp sẽ nhận được thông báo.');
      queryClient.invalidateQueries({ queryKey: qk.materials(courseId) });
      close();
    },
    onError: e => toast.error(e, 'Tải tài liệu thất bại'),
  });

  const uploadSyllabus = useMutation({
    mutationFn: (replace: boolean) => coursesApi.uploadSyllabus(courseId, files[0], title, replace),
    onSuccess: () => {
      toast.success('Đã cập nhật đề cương');
      queryClient.invalidateQueries({ queryKey: qk.syllabus(courseId) });
      close();
    },
    onError: e => toast.error(e, 'Tải đề cương thất bại'),
  });

  const deleteSyllabus = useMutation({
    mutationFn: () => coursesApi.deleteSyllabus(courseId),
    onSuccess: () => {
      toast.success('Đã xóa đề cương');
      queryClient.invalidateQueries({ queryKey: qk.syllabus(courseId) });
    },
    onError: e => toast.error(e, 'Xóa đề cương thất bại'),
  });

  const renameMaterial = useMutation({
    mutationFn: (material: Material) => coursesApi.renameMaterial(courseId, material._id, title.trim()),
    onSuccess: () => {
      toast.success('Đã đổi tên tài liệu');
      queryClient.invalidateQueries({ queryKey: qk.materials(courseId) });
      close();
    },
    onError: e => toast.error(e, 'Đổi tên thất bại'),
  });

  const deleteMaterial = useMutation({
    mutationFn: (material: Material) => coursesApi.deleteMaterial(courseId, material._id),
    onSuccess: () => {
      toast.success('Đã xóa tài liệu');
      queryClient.invalidateQueries({ queryKey: qk.materials(courseId) });
    },
    onError: e => toast.error(e, 'Xóa tài liệu thất bại'),
  });

  const materialOptions = (material: Material) => {
    dialog.actions({
      title: material.title,
      actions: [
        {
          label: 'Đổi tên',
          icon: Pencil,
          onPress: () => {
            setTitle(material.title);
            setSheet({ kind: 'rename', material });
          },
        },
        {
          label: 'Xóa tài liệu',
          icon: Trash2,
          destructive: true,
          onPress: () =>
            dialog.confirm({
              title: 'Xóa tài liệu?',
              message: `"${material.title}" sẽ bị xóa khỏi lớp.`,
              destructive: true,
              onConfirm: () => deleteMaterial.mutate(material),
            }),
        },
      ],
    });
  };

  const syllabusOptions = () => {
    dialog.actions({
      title: 'Đề cương học phần',
      actions: [
        { label: 'Thay đề cương mới', icon: Upload, onPress: () => setSheet({ kind: 'syllabus', replace: true }) },
        {
          label: 'Xóa đề cương',
          icon: Trash2,
          destructive: true,
          onPress: () =>
            dialog.confirm({
              title: 'Xóa đề cương?',
              message: 'Sinh viên sẽ không còn xem được đề cương này.',
              destructive: true,
              onConfirm: () => deleteSyllabus.mutate(),
            }),
        },
      ],
    });
  };

  const busy = uploadMaterials.isPending || uploadSyllabus.isPending || renameMaterial.isPending;

  return (
    <View style={styles.root}>
      <AnnouncementPreview
        items={resources.announcements.data}
        isLoading={resources.announcements.isLoading}
        error={resources.announcements.error}
        onRetry={() => resources.announcements.refetch()}
        onSeeAll={() => navigation.navigate('Announcements', { courseId })}
        action={
          <Button
            title="Đăng thông báo mới"
            icon={Megaphone}
            variant="secondary"
            size="sm"
            onPress={() => navigation.navigate('Announcements', { courseId })}
          />
        }
      />
      <SyllabusBlock
        syllabus={resources.syllabus.data}
        isLoading={resources.syllabus.isLoading}
        error={resources.syllabus.error}
        onRetry={() => resources.syllabus.refetch()}
        onOptions={resources.syllabus.data ? syllabusOptions : undefined}
        action={
          !resources.syllabus.data && !resources.syllabus.isLoading ? (
            <Button
              title="Tải đề cương lên"
              icon={FileUp}
              variant="outline"
              size="sm"
              onPress={() => setSheet({ kind: 'syllabus', replace: false })}
            />
          ) : null
        }
      />
      <MaterialsBlock
        materials={resources.materials.data}
        isLoading={resources.materials.isLoading}
        error={resources.materials.error}
        onRetry={() => resources.materials.refetch()}
        onOptions={materialOptions}
        action={
          <Button title="Thêm tài liệu" icon={FilePlus2} variant="outline" size="sm" onPress={() => setSheet({ kind: 'material' })} />
        }
      />

      <Sheet
        visible={sheet.kind === 'material' || sheet.kind === 'syllabus'}
        onClose={busy ? () => undefined : close}
        dismissable={!busy}
        title={sheet.kind === 'syllabus' ? (sheet.replace ? 'Thay đề cương' : 'Tải đề cương') : 'Thêm tài liệu'}
        subtitle={sheet.kind === 'syllabus' ? '1 tệp, tối đa 50MB' : 'Tối đa 10 tệp, mỗi tệp ≤ 50MB'}
        footer={
          <Button
            title="Tải lên"
            icon={Upload}
            fullWidth
            loading={busy}
            disabled={!files.length}
            onPress={() =>
              sheet.kind === 'syllabus' ? uploadSyllabus.mutate(sheet.replace) : uploadMaterials.mutate()
            }
          />
        }>
        <TextField
          label={sheet.kind === 'syllabus' ? 'Tiêu đề đề cương' : 'Tiêu đề (tùy chọn)'}
          value={title}
          onChangeText={setTitle}
          placeholder={sheet.kind === 'syllabus' ? 'VD: Đề cương chi tiết học phần' : 'Để trống sẽ dùng tên tệp'}
          maxLength={200}
        />
        <FilePickerField
          files={files}
          onChange={setFiles}
          rule={sheet.kind === 'syllabus' ? FILE_RULES.syllabus : FILE_RULES.material}
          multiple={sheet.kind !== 'syllabus'}
          disabled={busy}
        />
      </Sheet>

      <Sheet
        visible={sheet.kind === 'rename'}
        onClose={close}
        title="Đổi tên tài liệu"
        footer={
          <Button
            title="Lưu"
            fullWidth
            loading={renameMaterial.isPending}
            disabled={!title.trim()}
            onPress={() => sheet.kind === 'rename' && renameMaterial.mutate(sheet.material)}
          />
        }>
        <TextField label="Tên mới" value={title} onChangeText={setTitle} maxLength={200} autoFocus />
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.lg },
});
