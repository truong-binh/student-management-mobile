import type { Assignment, Course, Submission, UserRef } from '../types/models';

type Ref = string | { _id?: string; id?: string } | null | undefined;

/** Lấy id từ giá trị có thể là chuỗi ObjectId hoặc document đã populate. */
export function idOf(ref: Ref): string {
  if (!ref) {
    return '';
  }
  if (typeof ref === 'string') {
    return ref;
  }
  return ref._id ?? ref.id ?? '';
}

export function asObject<T extends object>(ref: string | T | null | undefined): T | null {
  return ref && typeof ref === 'object' ? ref : null;
}

export function assignmentOf(submission: Submission): Assignment | null {
  return asObject<Assignment>(submission.assignment);
}

export function courseOfAssignment(assignment: Assignment | null | undefined): Course | null {
  return assignment ? asObject<Course>(assignment.courseId) : null;
}

export function studentOf(submission: Submission): (UserRef & { _id: string }) | null {
  return asObject(submission.student);
}

export function lecturerName(course: Course | null | undefined) {
  const lecturer = course ? asObject<UserRef>(course.lecturerId ?? null) : null;
  return lecturer?.fullName ?? '';
}

export function initials(name: string | undefined | null) {
  if (!name) {
    return '?';
  }
  const parts = name.trim().split(/\s+/);
  const first = parts[0]?.[0] ?? '';
  const last = parts.length > 1 ? parts[parts.length - 1][0] : '';
  return (parts.length > 1 ? last + first : first).toUpperCase() || '?';
}

/** Gộp nhanh: map id → phần tử. */
export function indexBy<T>(items: T[], key: (item: T) => string): Record<string, T> {
  const out: Record<string, T> = {};
  for (const item of items) {
    const k = key(item);
    if (k) {
      out[k] = item;
    }
  }
  return out;
}
