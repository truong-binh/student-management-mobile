import { useMemo } from 'react';
import { useQueries, useQuery } from '@tanstack/react-query';
import { attendanceApi, gradesApi } from '../api/academic';
import { assignmentsApi, submissionsApi } from '../api/assignments';
import { coursesApi } from '../api/courses';
import type { Assignment, Course, Submission } from '../types/models';
import { idOf } from '../utils/entity';

export const qk = {
  courses: ['courses'] as const,
  course: (id: string) => ['course', id] as const,
  courseAssignments: (id: string) => ['course', id, 'assignments'] as const,
  announcements: (id: string) => ['course', id, 'announcements'] as const,
  materials: (id: string) => ['course', id, 'materials'] as const,
  syllabus: (id: string) => ['course', id, 'syllabus'] as const,
  students: (id: string) => ['course', id, 'students'] as const,
  studentCount: (id: string) => ['course', id, 'students', 'count'] as const,
  roster: (id: string) => ['course', id, 'students', 'roster'] as const,
  myAttendance: (id: string) => ['course', id, 'attendance', 'me'] as const,
  attendance: (id: string, week: number) => ['course', id, 'attendance', 'week', week] as const,
  finalGrade: (courseId: string, studentId: string) => ['course', courseId, 'grade', studentId] as const,
  assignment: (id: string) => ['assignment', id] as const,
  submissions: (assignmentId: string) => ['assignment', assignmentId, 'submissions'] as const,
  notSubmitted: (assignmentId: string) => ['assignment', assignmentId, 'not-submitted'] as const,
  feedbacks: (assignmentId: string) => ['assignment', assignmentId, 'feedbacks'] as const,
  submission: (id: string) => ['submission', id] as const,
  mySubmissions: ['my-submissions'] as const,
  notifications: ['notifications'] as const,
  unread: ['notifications', 'unread'] as const,
};

export function useCourses() {
  return useQuery({ queryKey: qk.courses, queryFn: () => coursesApi.list() });
}

export function useCourse(courseId: string) {
  return useQuery({ queryKey: qk.course(courseId), queryFn: () => coursesApi.get(courseId), enabled: !!courseId });
}

export function useCourseAssignments(courseId: string) {
  return useQuery({
    queryKey: qk.courseAssignments(courseId),
    queryFn: () => assignmentsApi.listByCourse(courseId),
    enabled: !!courseId,
  });
}

export function useAssignment(assignmentId: string) {
  return useQuery({
    queryKey: qk.assignment(assignmentId),
    queryFn: () => assignmentsApi.get(assignmentId),
    enabled: !!assignmentId,
  });
}

export function useMySubmissions(enabled = true) {
  return useQuery({ queryKey: qk.mySubmissions, queryFn: submissionsApi.mine, enabled });
}

export function useMyAttendance(courseId: string, enabled = true) {
  return useQuery({
    queryKey: qk.myAttendance(courseId),
    queryFn: () => attendanceApi.mine(courseId),
    enabled: enabled && !!courseId,
  });
}

export function useFinalGrade(courseId: string, studentId: string | undefined) {
  return useQuery({
    queryKey: qk.finalGrade(courseId, studentId ?? ''),
    queryFn: () => gradesApi.final(courseId, studentId as string),
    enabled: !!courseId && !!studentId,
  });
}

export interface AssignmentWithCourse extends Assignment {
  course: Course;
}

/**
 * Bài tập của tất cả lớp (gọi song song theo từng lớp, có cache).
 * Dùng cho Tổng quan, Hạn nộp, Lịch, tiến độ lớp.
 */
export function useAllAssignments(courses: Course[] | undefined) {
  const list = courses ?? [];
  const results = useQueries({
    queries: list.map(course => ({
      queryKey: qk.courseAssignments(course._id),
      queryFn: () => assignmentsApi.listByCourse(course._id),
    })),
  });
  const isLoading = results.some(r => r.isLoading);
  const error = results.find(r => r.error)?.error ?? null;
  const dataKey = results.map(r => r.dataUpdatedAt).join(',');
  const assignments = useMemo<AssignmentWithCourse[]>(() => {
    const out: AssignmentWithCourse[] = [];
    results.forEach((r, index) => {
      const course = list[index];
      r.data?.assignments?.forEach(a => out.push({ ...a, course }));
    });
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataKey, list]);
  const refetch = () => Promise.all(results.map(r => r.refetch()));
  return { assignments, isLoading, error, refetch };
}

/** GV: bài nộp của nhiều bài tập (song song). */
export function useSubmissionsForAssignments(assignmentIds: string[]) {
  const results = useQueries({
    queries: assignmentIds.map(id => ({
      queryKey: qk.submissions(id),
      queryFn: () => submissionsApi.byAssignment(id),
    })),
  });
  const dataKey = results.map(r => r.dataUpdatedAt).join(',');
  const byAssignment = useMemo(() => {
    const map: Record<string, Submission[]> = {};
    results.forEach((r, index) => {
      map[assignmentIds[index]] = r.data ?? [];
    });
    return map;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataKey, assignmentIds.join(',')]);
  return {
    byAssignment,
    isLoading: results.some(r => r.isLoading),
    error: results.find(r => r.error)?.error ?? null,
    refetch: () => Promise.all(results.map(r => r.refetch())),
  };
}

/** GV: sĩ số từng lớp (lấy `pagination.total` với limit=1). */
export function useStudentCounts(courseIds: string[]) {
  const results = useQueries({
    queries: courseIds.map(id => ({
      queryKey: qk.studentCount(id),
      queryFn: async () => (await coursesApi.students(id, { page: 1, limit: 1 })).pagination.total,
    })),
  });
  const dataKey = results.map(r => r.dataUpdatedAt).join(',');
  const counts = useMemo(() => {
    const map: Record<string, number> = {};
    results.forEach((r, index) => {
      map[courseIds[index]] = r.data ?? 0;
    });
    return map;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataKey, courseIds.join(',')]);
  return { counts, isLoading: results.some(r => r.isLoading), refetch: () => Promise.all(results.map(r => r.refetch())) };
}

/** Map assignmentId → bài nộp của SV đang đăng nhập. */
export function useSubmissionByAssignment(submissions: Submission[] | undefined) {
  return useMemo(() => {
    const map: Record<string, Submission> = {};
    (submissions ?? []).forEach(s => {
      const key = idOf(s.assignment as string | { _id: string });
      if (key) {
        map[key] = s;
      }
    });
    return map;
  }, [submissions]);
}
