import type { Tone } from '../theme';
import type { Course, Submission } from '../types/models';
import { assignmentOf, courseOfAssignment, idOf } from './entity';

/**
 * Một bài nộp được xem là "đã chấm" khi status = GRADED hoặc đã có điểm dạng số.
 * (Web dùng `score !== null` nên sai khi `score` là undefined — đã sửa ở Mobile.)
 */
export function isGraded(submission: Pick<Submission, 'status' | 'score'> | null | undefined) {
  if (!submission) {
    return false;
  }
  return submission.status === 'GRADED' || typeof submission.score === 'number';
}

export function formatScore(score: number | null | undefined, digits = 1) {
  if (typeof score !== 'number' || Number.isNaN(score)) {
    return '—';
  }
  return Number.isInteger(score) ? String(score) : score.toFixed(digits);
}

/** Xếp loại thang 10 (theo trang Kết quả bài tập trên Web). */
export function scoreLabel(score: number | null | undefined): { label: string; tone: Tone } {
  if (typeof score !== 'number') {
    return { label: 'Chưa chấm', tone: 'neutral' };
  }
  if (score >= 9) {
    return { label: 'Xuất sắc', tone: 'success' };
  }
  if (score >= 8) {
    return { label: 'Giỏi', tone: 'primary' };
  }
  if (score >= 6.5) {
    return { label: 'Khá', tone: 'info' };
  }
  if (score >= 5) {
    return { label: 'Trung bình', tone: 'warning' };
  }
  return { label: 'Yếu', tone: 'danger' };
}

/** Xếp loại GPA hệ 4 (theo trang Hồ sơ sinh viên trên Web). */
export function gpaRank(gpa: number | null): string {
  if (gpa === null) {
    return 'Chưa có dữ liệu';
  }
  if (gpa >= 3.6) {
    return 'Xuất sắc';
  }
  if (gpa >= 3.2) {
    return 'Giỏi';
  }
  if (gpa >= 2.5) {
    return 'Khá';
  }
  if (gpa >= 2.0) {
    return 'Trung bình';
  }
  if (gpa >= 1.0) {
    return 'Yếu';
  }
  return 'Kém';
}

export interface SemesterGpa {
  semester: string;
  gpa: number | null;
  credits: number;
  courses: { course: Course; gpa: number | null; gradedCount: number }[];
}

export interface GpaReport {
  overall: number | null;
  totalCredits: number;
  accumulatedCredits: number;
  semesters: SemesterGpa[];
}

/**
 * GPA hệ 4 tính ở client giống Web (User/Profile):
 * - Mỗi bài đã chấm quy đổi score / maxScore * 4, lấy trung bình theo học phần.
 * - Trung bình có trọng số tín chỉ (tín chỉ 0 → trọng số 1) theo học kỳ và toàn khóa.
 * - Tín chỉ tích lũy = tổng tín chỉ các học phần có ít nhất 1 bài đã chấm.
 */
export function computeGpaReport(courses: Course[], submissions: Submission[]): GpaReport {
  const perCourse: Record<string, number[]> = {};
  for (const submission of submissions) {
    if (!isGraded(submission) || typeof submission.score !== 'number') {
      continue;
    }
    const assignment = assignmentOf(submission);
    const courseId = idOf(courseOfAssignment(assignment) ?? assignment?.courseId ?? null);
    const maxScore = assignment?.maxScore && assignment.maxScore > 0 ? assignment.maxScore : 10;
    if (!courseId) {
      continue;
    }
    (perCourse[courseId] ??= []).push(Math.min(4, Math.max(0, (submission.score / maxScore) * 4)));
  }

  const semesterMap: Record<string, SemesterGpa> = {};
  let weightedSum = 0;
  let weightTotal = 0;
  let totalCredits = 0;
  let accumulatedCredits = 0;

  for (const course of courses) {
    const credits = Number(course.credits) || 0;
    totalCredits += credits;
    const scores = perCourse[course._id] ?? [];
    const courseGpa = scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : null;
    const semester = course.semester?.trim() || 'Chưa xác định';
    const bucket = (semesterMap[semester] ??= { semester, gpa: null, credits: 0, courses: [] });
    bucket.credits += credits;
    bucket.courses.push({ course, gpa: courseGpa, gradedCount: scores.length });
    if (courseGpa !== null) {
      const weight = credits > 0 ? credits : 1;
      weightedSum += courseGpa * weight;
      weightTotal += weight;
      accumulatedCredits += credits;
    }
  }

  const semesters = Object.values(semesterMap).map(bucket => {
    let sum = 0;
    let total = 0;
    for (const item of bucket.courses) {
      if (item.gpa !== null) {
        const weight = Number(item.course.credits) > 0 ? Number(item.course.credits) : 1;
        sum += item.gpa * weight;
        total += weight;
      }
    }
    return { ...bucket, gpa: total ? sum / total : null };
  });
  semesters.sort((a, b) => semesterSortKey(a.semester) - semesterSortKey(b.semester));

  return {
    overall: weightTotal ? weightedSum / weightTotal : null,
    totalCredits,
    accumulatedCredits,
    semesters,
  };
}

/** "Học kỳ 2 - 2025" → 2025*10 + 2; "Học kỳ Hè - 2025" → 2025*10 + 3. */
export function semesterSortKey(semester: string): number {
  const year = Number(semester.match(/(\d{4})/)?.[1] ?? 0);
  const lower = semester.toLowerCase();
  const term = lower.includes('hè') ? 3 : Number(lower.match(/kỳ\s*(\d)/)?.[1] ?? 0);
  return year * 10 + term;
}

/** "Học kỳ 2 - 2025" → "HK2-2025" (nhãn biểu đồ). */
export function shortSemester(semester: string): string {
  const year = semester.match(/(\d{4})/)?.[1];
  const lower = semester.toLowerCase();
  const term = lower.includes('hè') ? 'Hè' : lower.match(/kỳ\s*(\d)/)?.[1];
  return year && term ? `HK${term}-${year}` : semester;
}

export function average(values: number[]): number | null {
  return values.length ? values.reduce((a, b) => a + b, 0) / values.length : null;
}

/**
 * Điểm chuyên cần — cùng công thức `calculateAttendanceScore` của backend:
 * 10 − 1 × vắng không phép − 0,5 × (đi muộn + nghỉ có phép), không âm.
 */
export function attendanceScore(summary: { absent: number; late: number; excused: number } | null | undefined) {
  if (!summary) {
    return 10;
  }
  const score = 10 - summary.absent - 0.5 * (summary.late + summary.excused);
  return score < 0 ? 0 : score;
}
