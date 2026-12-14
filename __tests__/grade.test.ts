import { initials } from '../src/utils/entity';
import {
  attendanceScore,
  average,
  computeGpaReport,
  formatScore,
  gpaRank,
  isGraded,
  scoreLabel,
  semesterSortKey,
  shortSemester,
} from '../src/utils/grade';
import type { Course, Submission } from '../src/types/models';

describe('isGraded', () => {
  it('nhận GRADED hoặc có điểm số', () => {
    expect(isGraded({ status: 'GRADED', score: null })).toBe(true);
    expect(isGraded({ status: 'SUBMITTED', score: 7 })).toBe(true);
    expect(isGraded({ status: 'SUBMITTED', score: null })).toBe(false);
    expect(isGraded({ status: 'SUBMITTED', score: undefined })).toBe(false);
    expect(isGraded(null)).toBe(false);
  });
});

describe('formatScore', () => {
  it('giữ số nguyên, làm tròn số lẻ', () => {
    expect(formatScore(8)).toBe('8');
    expect(formatScore(7.25)).toBe('7.3');
    expect(formatScore(7.256, 2)).toBe('7.26');
    expect(formatScore(null)).toBe('—');
    expect(formatScore(Number.NaN)).toBe('—');
  });
});

describe('scoreLabel', () => {
  it.each([
    [9, 'Xuất sắc'],
    [8.99, 'Giỏi'],
    [8, 'Giỏi'],
    [6.5, 'Khá'],
    [6.49, 'Trung bình'],
    [5, 'Trung bình'],
    [4.99, 'Yếu'],
  ])('%p → %s', (score, label) => {
    expect(scoreLabel(score).label).toBe(label);
  });
  it('chưa chấm', () => expect(scoreLabel(undefined).label).toBe('Chưa chấm'));
});

describe('gpaRank', () => {
  it.each([
    [3.6, 'Xuất sắc'],
    [3.2, 'Giỏi'],
    [2.5, 'Khá'],
    [2.0, 'Trung bình'],
    [1.0, 'Yếu'],
    [0.5, 'Kém'],
  ])('%p → %s', (gpa, rank) => expect(gpaRank(gpa)).toBe(rank));
  it('null', () => expect(gpaRank(null)).toBe('Chưa có dữ liệu'));
});

describe('attendanceScore (khớp calculateAttendanceScore của backend)', () => {
  it('10 − vắng − 0,5 × (muộn + có phép)', () => {
    expect(attendanceScore({ absent: 0, late: 0, excused: 0 })).toBe(10);
    expect(attendanceScore({ absent: 2, late: 1, excused: 1 })).toBe(7);
    expect(attendanceScore({ absent: 3, late: 1, excused: 0 })).toBe(6.5);
  });
  it('không âm', () => expect(attendanceScore({ absent: 15, late: 0, excused: 0 })).toBe(0));
  it('không có dữ liệu → 10', () => expect(attendanceScore(null)).toBe(10));
});

describe('computeGpaReport', () => {
  const courses: Course[] = [
    { _id: 'c1', courseCode: 'A', courseName: 'A', credits: 3, semester: 'Học kỳ 1 - 2025' },
    { _id: 'c2', courseCode: 'B', courseName: 'B', credits: 2, semester: 'Học kỳ 1 - 2025' },
    { _id: 'c3', courseCode: 'C', courseName: 'C', credits: 4, semester: 'Học kỳ 2 - 2025' },
  ];
  const sub = (id: string, courseId: string, score: number, maxScore = 10): Submission => ({
    _id: id,
    assignment: { _id: `a-${id}`, courseId, title: 't', dueDate: '2025-01-01', maxScore },
    student: 's',
    status: 'GRADED',
    score,
  });

  it('quy đổi hệ 4, trung bình theo học phần, trọng số tín chỉ', () => {
    const report = computeGpaReport(courses, [sub('1', 'c1', 10), sub('2', 'c1', 5), sub('3', 'c2', 8)]);
    // c1: (4 + 2) / 2 = 3 ; c2: 3.2 ; HK1 = (3*3 + 3.2*2) / 5 = 3.08
    expect(report.overall).toBeCloseTo(3.08, 5);
    expect(report.totalCredits).toBe(9);
    expect(report.accumulatedCredits).toBe(5);
    const hk1 = report.semesters.find(s => s.semester === 'Học kỳ 1 - 2025');
    expect(hk1?.gpa).toBeCloseTo(3.08, 5);
    expect(report.semesters.find(s => s.semester === 'Học kỳ 2 - 2025')?.gpa).toBeNull();
  });

  it('bỏ qua bài chưa chấm và giới hạn trong [0, 4]', () => {
    const notGraded: Submission = { ...sub('9', 'c3', 0), status: 'SUBMITTED', score: null };
    const report = computeGpaReport(courses, [notGraded, sub('4', 'c3', 120, 100)]);
    expect(report.overall).toBe(4);
  });

  it('không có điểm → overall null', () => {
    expect(computeGpaReport(courses, []).overall).toBeNull();
  });
});

describe('học kỳ', () => {
  it('sắp xếp và rút gọn', () => {
    expect(semesterSortKey('Học kỳ Hè - 2025')).toBeGreaterThan(semesterSortKey('Học kỳ 2 - 2025'));
    expect(semesterSortKey('Học kỳ 1 - 2026')).toBeGreaterThan(semesterSortKey('Học kỳ Hè - 2025'));
    expect(shortSemester('Học kỳ 2 - 2025')).toBe('HK2-2025');
    expect(shortSemester('Học kỳ Hè - 2024')).toBe('HKHè-2024');
    expect(shortSemester('Khác')).toBe('Khác');
  });
  it('average', () => {
    expect(average([])).toBeNull();
    expect(average([6, 8])).toBe(7);
  });
});

describe('initials', () => {
  it('tên + họ, bỏ ký tự không phải chữ', () => {
    expect(initials('Nguyễn Văn An')).toBe('AN');
    expect(initials('[TEST] Nguyễn An 901')).toBe('AN');
    expect(initials('Đạt')).toBe('Đ');
    expect(initials('  ')).toBe('?');
    expect(initials(null)).toBe('?');
  });
});
