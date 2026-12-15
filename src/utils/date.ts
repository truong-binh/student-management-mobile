import dayjs from 'dayjs';
import 'dayjs/locale/vi';
import relativeTime from 'dayjs/plugin/relativeTime';
import isoWeek from 'dayjs/plugin/isoWeek';

dayjs.extend(relativeTime);
dayjs.extend(isoWeek);
dayjs.locale('vi');

export { dayjs };

type DateInput = string | number | Date | null | undefined;

export function formatDate(value: DateInput, fallback = '—') {
  return value ? dayjs(value).format('DD/MM/YYYY') : fallback;
}

export function formatDateTime(value: DateInput, fallback = '—') {
  return value ? dayjs(value).format('HH:mm, DD/MM/YYYY') : fallback;
}

export function formatTime(value: DateInput, fallback = '—') {
  return value ? dayjs(value).format('HH:mm') : fallback;
}

/** "vừa xong", "5 phút trước"… tối đa 7 ngày, sau đó hiện ngày (giống Web). */
export function formatRelative(value: DateInput, now: number = Date.now()) {
  if (!value) {
    return '';
  }
  const date = dayjs(value);
  const diffSeconds = Math.max(0, Math.floor((now - date.valueOf()) / 1000));
  if (diffSeconds < 60) {
    return 'vừa xong';
  }
  const minutes = Math.floor(diffSeconds / 60);
  if (minutes < 60) {
    return `${minutes} phút trước`;
  }
  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    return `${hours} giờ trước`;
  }
  const days = Math.floor(hours / 24);
  if (days <= 7) {
    return `${days} ngày trước`;
  }
  return date.format('DD/MM/YYYY');
}

export function isOverdue(dueDate: DateInput, now: number = Date.now()) {
  return Boolean(dueDate) && dayjs(dueDate).valueOf() < now;
}

export function hoursUntil(dueDate: DateInput, now: number = Date.now()) {
  if (!dueDate) {
    return Number.POSITIVE_INFINITY;
  }
  return (dayjs(dueDate).valueOf() - now) / 3_600_000;
}

/** Văn bản hạn nộp: "Còn N giờ" (≤24h), "Còn N ngày" (≤7 ngày), ngược lại "HH:mm - DD/MM/YYYY". */
export function formatDeadline(dueDate: DateInput, now: number = Date.now()) {
  if (!dueDate) {
    return '—';
  }
  const hours = hoursUntil(dueDate, now);
  if (hours < 0) {
    return `Quá hạn ${dayjs(dueDate).format('HH:mm - DD/MM/YYYY')}`;
  }
  if (hours <= 24) {
    return `Còn ${Math.max(1, Math.floor(hours))} giờ`;
  }
  if (hours <= 24 * 7) {
    return `Còn ${Math.floor(hours / 24)} ngày`;
  }
  return dayjs(dueDate).format('HH:mm - DD/MM/YYYY');
}

/** Chỉ phần tương đối ("Còn 5 giờ", "Còn 3 ngày") khi hạn còn ≤ 7 ngày; ngược lại null (tránh lặp ngày giờ). */
export function relativeDeadline(dueDate: DateInput, now: number = Date.now()): string | null {
  const hours = hoursUntil(dueDate, now);
  if (!Number.isFinite(hours) || hours < 0 || hours > 24 * 7) {
    return null;
  }
  return formatDeadline(dueDate, now);
}

export interface Countdown {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  expired: boolean;
}

export function getCountdown(dueDate: DateInput, now: number = Date.now()): Countdown {
  const diff = dueDate ? dayjs(dueDate).valueOf() - now : 0;
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, expired: true };
  }
  const totalSeconds = Math.floor(diff / 1000);
  return {
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
    expired: false,
  };
}

export function greeting(now: Date = new Date()) {
  const hour = now.getHours();
  if (hour < 11) {
    return 'Chào buổi sáng';
  }
  if (hour < 14) {
    return 'Chào buổi trưa';
  }
  if (hour < 18) {
    return 'Chào buổi chiều';
  }
  return 'Chào buổi tối';
}
