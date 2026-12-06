import { useMemo } from 'react';
import type { Course, Submission } from '../types/models';
import { idOf } from '../utils/entity';
import { isGraded } from '../utils/grade';
import { isOverdue } from '../utils/date';
import {
  AssignmentWithCourse,
  useAllAssignments,
  useCourses,
  useMySubmissions,
  useStudentCounts,
  useSubmissionByAssignment,
  useSubmissionsForAssignments,
} from './queries';

export type StudentAssignmentState = 'open' | 'submitted' | 'graded' | 'overdue';

export interface StudentAssignmentItem extends AssignmentWithCourse {
  submission: Submission | null;
  state: StudentAssignmentState;
}

export function studentAssignmentState(
  assignment: { dueDate: string },
  submission: Submission | null | undefined,
  now = Date.now(),
): StudentAssignmentState {
  if (submission) {
    return isGraded(submission) ? 'graded' : 'submitted';
  }
  return isOverdue(assignment.dueDate, now) ? 'overdue' : 'open';
}

/** Dữ liệu tổng hợp phía sinh viên: lớp, bài tập mọi lớp, bài nộp của tôi. */
export function useStudentOverview() {
  const coursesQuery = useCourses();
  const courses = useMemo(() => coursesQuery.data?.items ?? [], [coursesQuery.data]);
  const assignmentsQuery = useAllAssignments(courses);
  const submissionsQuery = useMySubmissions();
  const submissionMap = useSubmissionByAssignment(submissionsQuery.data);

  const items = useMemo<StudentAssignmentItem[]>(() => {
    const now = Date.now();
    return assignmentsQuery.assignments.map(a => {
      const submission = submissionMap[a._id] ?? null;
      return { ...a, submission, state: studentAssignmentState(a, submission, now) };
    });
  }, [assignmentsQuery.assignments, submissionMap]);

  const gradedSubmissions = useMemo(
    () => (submissionsQuery.data ?? []).filter(s => isGraded(s) && typeof s.score === 'number'),
    [submissionsQuery.data],
  );

  return {
    courses,
    items,
    submissions: submissionsQuery.data ?? [],
    gradedSubmissions,
    submissionMap,
    isLoading: coursesQuery.isLoading || assignmentsQuery.isLoading || submissionsQuery.isLoading,
    isRefetching: coursesQuery.isRefetching || submissionsQuery.isRefetching,
    error: coursesQuery.error ?? submissionsQuery.error ?? assignmentsQuery.error,
    refetch: async () => {
      await Promise.all([coursesQuery.refetch(), submissionsQuery.refetch(), assignmentsQuery.refetch()]);
    },
  };
}

export interface LecturerCourseStats {
  course: Course;
  studentCount: number;
  assignmentCount: number;
  submitted: number;
  graded: number;
  ungraded: number;
  appeals: number;
  pendingAppeals: number;
}

/** Dữ liệu tổng hợp phía giảng viên: lớp, sĩ số, bài tập, bài nộp và phúc khảo. */
export function useLecturerOverview() {
  const coursesQuery = useCourses();
  const courses = useMemo(() => coursesQuery.data?.items ?? [], [coursesQuery.data]);
  const courseIds = useMemo(() => courses.map(c => c._id), [courses]);
  const countsQuery = useStudentCounts(courseIds);
  const assignmentsQuery = useAllAssignments(courses);
  const assignmentIds = useMemo(() => assignmentsQuery.assignments.map(a => a._id), [assignmentsQuery.assignments]);
  const submissionsQuery = useSubmissionsForAssignments(assignmentIds);

  const stats = useMemo<LecturerCourseStats[]>(() => {
    return courses.map(course => {
      const own = assignmentsQuery.assignments.filter(a => idOf(a.course) === course._id);
      let submitted = 0;
      let graded = 0;
      let appeals = 0;
      let pendingAppeals = 0;
      own.forEach(a => {
        (submissionsQuery.byAssignment[a._id] ?? []).forEach(s => {
          submitted += 1;
          if (isGraded(s)) {
            graded += 1;
          }
          if (s.feedbackStatus && s.feedbackStatus !== 'NONE') {
            appeals += 1;
            if (s.feedbackStatus === 'PENDING') {
              pendingAppeals += 1;
            }
          }
        });
      });
      return {
        course,
        studentCount: countsQuery.counts[course._id] ?? 0,
        assignmentCount: own.length,
        submitted,
        graded,
        ungraded: submitted - graded,
        appeals,
        pendingAppeals,
      };
    });
  }, [courses, assignmentsQuery.assignments, submissionsQuery.byAssignment, countsQuery.counts]);

  const totals = useMemo(
    () =>
      stats.reduce(
        (acc, s) => ({
          students: acc.students + s.studentCount,
          submitted: acc.submitted + s.submitted,
          graded: acc.graded + s.graded,
          ungraded: acc.ungraded + s.ungraded,
          pendingAppeals: acc.pendingAppeals + s.pendingAppeals,
        }),
        { students: 0, submitted: 0, graded: 0, ungraded: 0, pendingAppeals: 0 },
      ),
    [stats],
  );

  return {
    courses,
    assignments: assignmentsQuery.assignments,
    submissionsByAssignment: submissionsQuery.byAssignment,
    studentCounts: countsQuery.counts,
    stats,
    totals,
    isLoading: coursesQuery.isLoading || assignmentsQuery.isLoading,
    isLoadingDetails: submissionsQuery.isLoading || countsQuery.isLoading,
    isRefetching: coursesQuery.isRefetching,
    error: coursesQuery.error ?? assignmentsQuery.error ?? submissionsQuery.error,
    refetch: async () => {
      await coursesQuery.refetch();
      await Promise.all([countsQuery.refetch(), assignmentsQuery.refetch(), submissionsQuery.refetch()]);
    },
  };
}
