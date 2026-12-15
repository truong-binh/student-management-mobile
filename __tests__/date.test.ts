import { formatDeadline, formatRelative, getCountdown, hoursUntil, isOverdue, relativeDeadline } from '../src/utils/date';

const NOW = new Date('2026-12-17T10:00:00+07:00').getTime();
const plus = (ms: number) => new Date(NOW + ms).toISOString();
const HOUR = 3_600_000;

describe('hạn nộp', () => {
  it('isOverdue / hoursUntil', () => {
    expect(isOverdue(plus(-1000), NOW)).toBe(true);
    expect(isOverdue(plus(1000), NOW)).toBe(false);
    expect(isOverdue(undefined, NOW)).toBe(false);
    expect(hoursUntil(plus(5 * HOUR), NOW)).toBe(5);
    expect(hoursUntil(null, NOW)).toBe(Number.POSITIVE_INFINITY);
  });

  it('formatDeadline giống Web', () => {
    expect(formatDeadline(plus(30 * 60 * 1000), NOW)).toBe('Còn 1 giờ');
    expect(formatDeadline(plus(5.5 * HOUR), NOW)).toBe('Còn 5 giờ');
    expect(formatDeadline(plus(24 * HOUR), NOW)).toBe('Còn 24 giờ');
    expect(formatDeadline(plus(3 * 24 * HOUR + HOUR), NOW)).toBe('Còn 3 ngày');
    expect(formatDeadline(plus(-HOUR), NOW)).toMatch(/^Quá hạn \d{2}:\d{2} - \d{2}\/\d{2}\/\d{4}$/);
    expect(formatDeadline(plus(10 * 24 * HOUR), NOW)).toMatch(/^\d{2}:\d{2} - \d{2}\/\d{2}\/\d{4}$/);
    expect(formatDeadline(undefined, NOW)).toBe('—');
  });

  it('getCountdown', () => {
    expect(getCountdown(plus(-1), NOW).expired).toBe(true);
    expect(getCountdown(plus(26 * HOUR + 61 * 1000), NOW)).toEqual({
      days: 1,
      hours: 2,
      minutes: 1,
      seconds: 1,
      expired: false,
    });
  });
});

describe('formatRelative', () => {
  it.each([
    [10 * 1000, 'vừa xong'],
    [5 * 60 * 1000, '5 phút trước'],
    [3 * HOUR, '3 giờ trước'],
    [2 * 24 * HOUR, '2 ngày trước'],
  ])('%p ms trước → %s', (ago, text) => expect(formatRelative(plus(-ago), NOW)).toBe(text));
  it('quá 7 ngày hiển thị ngày', () => expect(formatRelative(plus(-9 * 24 * HOUR), NOW)).toMatch(/^\d{2}\/\d{2}\/\d{4}$/));
  it('rỗng', () => expect(formatRelative(undefined, NOW)).toBe(''));
});

describe('relativeDeadline', () => {
  it('chỉ trả phần tương đối khi còn ≤ 7 ngày', () => {
    expect(relativeDeadline(plus(5.5 * HOUR), NOW)).toBe('Còn 5 giờ');
    expect(relativeDeadline(plus(3 * 24 * HOUR + HOUR), NOW)).toBe('Còn 3 ngày');
    expect(relativeDeadline(plus(7 * 24 * HOUR + 60_000), NOW)).toBeNull();
    expect(relativeDeadline(plus(-HOUR), NOW)).toBeNull();
    expect(relativeDeadline(undefined, NOW)).toBeNull();
  });
});
