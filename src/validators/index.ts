import { z } from 'zod';

const email = z
  .string()
  .trim()
  .min(1, 'Vui lòng nhập email')
  .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Email không hợp lệ');

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Vui lòng nhập mật khẩu'),
});
export type LoginForm = z.infer<typeof loginSchema>;

/** Mã SV PTIT: B + 2 số khóa + 4 chữ cái + 3 số (VD B23DCCN001) — cùng regex với model User. */
export const USER_CODE_REGEX = /^B\d{2}[A-Z]{4}\d{3}$/;

/** Tách khóa + số thứ tự từ email PTIT: ten.b23dccn001@stu.ptit.edu.vn → { year: '23', number: '001' }. */
export function parsePtitEmail(value: string) {
  const local = value.split('@')[0] ?? '';
  const code = local.split('.').pop() ?? '';
  const match = code.match(/^b(\d{2})[a-z]+(\d{3})$/i);
  return match ? { year: match[1], number: match[2] } : null;
}

export function parseUserCode(value: string) {
  const match = value.trim().toUpperCase().match(/^B(\d{2})[A-Z]{4}(\d{3})$/);
  return match ? { year: match[1], number: match[2] } : null;
}

export const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Vui lòng nhập họ và tên').max(100, 'Họ tên quá dài'),
    userCode: z
      .string()
      .trim()
      .min(1, 'Vui lòng nhập mã sinh viên')
      .transform(v => v.toUpperCase())
      .refine(v => USER_CODE_REGEX.test(v), 'Mã sinh viên không đúng định dạng (VD: B23DCCN001)'),
    email: email.refine(v => v.toLowerCase().endsWith('@stu.ptit.edu.vn'), 'Email phải có đuôi @stu.ptit.edu.vn'),
    className: z.string().trim().max(50, 'Tên lớp quá dài').optional(),
    password: z.string().min(6, 'Mật khẩu phải có ít nhất 6 ký tự'),
    confirmPassword: z.string().min(1, 'Vui lòng nhập lại mật khẩu'),
  })
  .superRefine((data, ctx) => {
    if (data.password !== data.confirmPassword) {
      ctx.addIssue({ code: 'custom', path: ['confirmPassword'], message: 'Mật khẩu nhập lại không khớp' });
    }
    const fromEmail = parsePtitEmail(data.email);
    const fromCode = parseUserCode(data.userCode);
    if (data.email.toLowerCase().endsWith('@stu.ptit.edu.vn') && !fromEmail) {
      ctx.addIssue({ code: 'custom', path: ['email'], message: 'Định dạng email không hợp lệ. Nhập đúng mail PTIT của bạn' });
    }
    if (fromEmail && fromCode) {
      if (fromEmail.year !== fromCode.year) {
        ctx.addIssue({
          code: 'custom',
          path: ['email'],
          message: `Khóa trong email (B${fromEmail.year}) không khớp với mã sinh viên (B${fromCode.year})`,
        });
      } else if (fromEmail.number !== fromCode.number) {
        ctx.addIssue({
          code: 'custom',
          path: ['email'],
          message: `Số thứ tự trong email (${fromEmail.number}) không khớp với mã sinh viên (${fromCode.number})`,
        });
      }
    }
  });
export type RegisterForm = z.input<typeof registerSchema>;

export const forgotPasswordSchema = z.object({ email });
export type ForgotPasswordForm = z.infer<typeof forgotPasswordSchema>;

/** Nhận token thuần hoặc cả đường dẫn trong email (…/forgot-password?token=xxx). */
export function extractResetToken(input: string): string {
  const trimmed = input.trim();
  const match = trimmed.match(/[?&]token=([^&#\s]+)/);
  return match ? decodeURIComponent(match[1]) : trimmed;
}

export const resetPasswordSchema = z
  .object({
    token: z
      .string()
      .trim()
      .min(1, 'Vui lòng dán mã hoặc đường dẫn trong email')
      .refine(v => /^[a-f0-9]{32,}$/i.test(extractResetToken(v)), 'Mã đặt lại mật khẩu không hợp lệ'),
    password: z.string().min(6, 'Mật khẩu phải có ít nhất 6 ký tự'),
    confirmPassword: z.string().min(1, 'Vui lòng nhập lại mật khẩu'),
  })
  .refine(d => d.password === d.confirmPassword, { path: ['confirmPassword'], message: 'Mật khẩu nhập lại không khớp' });
export type ResetPasswordForm = z.infer<typeof resetPasswordSchema>;

export const changePasswordSchema = z
  .object({
    oldPassword: z.string().min(1, 'Vui lòng nhập mật khẩu hiện tại'),
    newPassword: z.string().min(6, 'Mật khẩu mới phải có ít nhất 6 ký tự'),
    confirmPassword: z.string().min(1, 'Vui lòng nhập lại mật khẩu mới'),
  })
  .refine(d => d.newPassword === d.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Mật khẩu nhập lại không khớp',
  });
export type ChangePasswordForm = z.infer<typeof changePasswordSchema>;

const numberField = (label: string, min: number, max: number) =>
  z.coerce
    .number({ error: `${label} phải là số` })
    .refine(v => !Number.isNaN(v), `${label} phải là số`)
    .min(min, `${label} tối thiểu ${min}`)
    .max(max, `${label} tối đa ${max}`);

export const courseSchema = z.object({
  courseCode: z
    .string()
    .trim()
    .min(1, 'Vui lòng nhập mã lớp học phần')
    .regex(/^[a-zA-Z0-9]+$/, 'Mã chỉ gồm chữ cái và số, không khoảng trắng'),
  courseName: z.string().trim().min(1, 'Vui lòng nhập tên học phần').max(100, 'Tên tối đa 100 ký tự'),
  semester: z.string().trim().min(1, 'Vui lòng chọn học kỳ'),
  credits: numberField('Số tín chỉ', 1, 10).refine(Number.isInteger, 'Số tín chỉ phải là số nguyên'),
  description: z.string().trim().max(2000, 'Mô tả quá dài').optional(),
});
export type CourseFormValues = z.input<typeof courseSchema>;

export const assignmentSchema = z.object({
  title: z.string().trim().min(1, 'Vui lòng nhập tiêu đề').max(200, 'Tiêu đề tối đa 200 ký tự'),
  description: z.string().trim().max(5000, 'Mô tả quá dài').optional(),
  // Backend: 0 < maxScore ≤ 100 (mặc định 10).
  maxScore: numberField('Điểm tối đa', 0, 100).refine(v => v > 0, 'Điểm tối đa phải lớn hơn 0'),
  dueDate: z
    .date({ error: 'Vui lòng chọn hạn nộp' })
    .refine(d => d.getTime() > Date.now(), 'Hạn nộp phải là thời điểm trong tương lai'),
});
export type AssignmentFormValues = z.input<typeof assignmentSchema>;

export const scoreSchema = (max: number) => numberField('Điểm', 0, max);

export const appealSchema = z.object({
  content: z.string().trim().min(1, 'Vui lòng nhập nội dung').max(1000, 'Tối đa 1000 ký tự'),
});
