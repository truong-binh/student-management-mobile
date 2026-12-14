import {
  assignmentSchema,
  changePasswordSchema,
  courseSchema,
  extractResetToken,
  loginSchema,
  parsePtitEmail,
  registerSchema,
  resetPasswordSchema,
} from '../src/validators';

const firstError = (result: { success: boolean; error?: { issues: { message: string; path: PropertyKey[] }[] } }) =>
  result.success ? null : result.error!.issues[0];

describe('loginSchema', () => {
  it('bắt buộc email hợp lệ và mật khẩu', () => {
    expect(loginSchema.safeParse({ email: 'a@b.vn', password: 'x' }).success).toBe(true);
    expect(firstError(loginSchema.safeParse({ email: 'abc', password: 'x' }))?.message).toBe('Email không hợp lệ');
    expect(firstError(loginSchema.safeParse({ email: 'a@b.vn', password: '' }))?.message).toBe('Vui lòng nhập mật khẩu');
  });
});

describe('registerSchema (giống Web Register)', () => {
  const base = {
    fullName: 'Nguyễn Văn A',
    userCode: 'b23dccn001',
    email: 'a.b23dccn001@stu.ptit.edu.vn',
    className: 'D23CQCN01-B',
    password: '123456',
    confirmPassword: '123456',
  };
  it('hợp lệ và tự viết hoa mã SV', () => {
    const r = registerSchema.safeParse(base);
    expect(r.success).toBe(true);
    expect(r.success && r.data.userCode).toBe('B23DCCN001');
  });
  it('email phải @stu.ptit.edu.vn', () => {
    expect(firstError(registerSchema.safeParse({ ...base, email: 'a@gmail.com' }))?.message).toMatch(/stu\.ptit\.edu\.vn/);
  });
  it('khóa trong email phải khớp mã SV', () => {
    const r = registerSchema.safeParse({ ...base, email: 'a.b22dccn001@stu.ptit.edu.vn' });
    expect(firstError(r)?.message).toMatch(/Khóa trong email/);
  });
  it('số thứ tự phải khớp', () => {
    const r = registerSchema.safeParse({ ...base, email: 'a.b23dccn002@stu.ptit.edu.vn' });
    expect(firstError(r)?.message).toMatch(/Số thứ tự/);
  });
  it('mật khẩu nhập lại', () => {
    const r = registerSchema.safeParse({ ...base, confirmPassword: '654321' });
    expect(firstError(r)?.path).toEqual(['confirmPassword']);
  });
  it('parsePtitEmail', () => {
    expect(parsePtitEmail('ten.b23dccn001@stu.ptit.edu.vn')).toEqual({ year: '23', number: '001' });
    expect(parsePtitEmail('abc@stu.ptit.edu.vn')).toBeNull();
  });
});

describe('đặt lại mật khẩu', () => {
  const token = 'a'.repeat(64);
  it('nhận cả đường dẫn trong email', () => {
    expect(extractResetToken(`https://site/forgot-password?token=${token}`)).toBe(token);
    expect(extractResetToken(`  ${token} `)).toBe(token);
  });
  it('schema', () => {
    expect(resetPasswordSchema.safeParse({ token, password: '123456', confirmPassword: '123456' }).success).toBe(true);
    expect(resetPasswordSchema.safeParse({ token: 'xyz', password: '123456', confirmPassword: '123456' }).success).toBe(false);
  });
  it('đổi mật khẩu', () => {
    expect(changePasswordSchema.safeParse({ oldPassword: 'a', newPassword: '12345', confirmPassword: '12345' }).success).toBe(false);
    expect(changePasswordSchema.safeParse({ oldPassword: 'a', newPassword: '123456', confirmPassword: '123456' }).success).toBe(true);
  });
});

describe('courseSchema (khớp course.service)', () => {
  const base = { courseCode: 'INT1340N01', courseName: 'Lập trình Web', semester: 'Học kỳ 1 - 2026', credits: 3 };
  it('hợp lệ', () => expect(courseSchema.safeParse(base).success).toBe(true));
  it('mã lớp không có khoảng trắng/ký tự đặc biệt', () => {
    expect(courseSchema.safeParse({ ...base, courseCode: 'INT 13' }).success).toBe(false);
  });
  it('tín chỉ 1–10, số nguyên', () => {
    expect(courseSchema.safeParse({ ...base, credits: 0 }).success).toBe(false);
    expect(courseSchema.safeParse({ ...base, credits: 11 }).success).toBe(false);
    expect(courseSchema.safeParse({ ...base, credits: 2.5 }).success).toBe(false);
    expect(courseSchema.safeParse({ ...base, credits: '4' }).success).toBe(true);
  });
  it('tên ≤ 100 ký tự', () => {
    expect(courseSchema.safeParse({ ...base, courseName: 'x'.repeat(101) }).success).toBe(false);
  });
});

describe('assignmentSchema (khớp assignment.service)', () => {
  const future = new Date(Date.now() + 86_400_000);
  it('hợp lệ', () => expect(assignmentSchema.safeParse({ title: 'BT1', maxScore: 10, dueDate: future }).success).toBe(true));
  it('hạn nộp phải ở tương lai', () => {
    expect(assignmentSchema.safeParse({ title: 'BT1', maxScore: 10, dueDate: new Date(Date.now() - 1000) }).success).toBe(false);
  });
  it('0 < điểm tối đa ≤ 100', () => {
    expect(assignmentSchema.safeParse({ title: 'BT1', maxScore: 0, dueDate: future }).success).toBe(false);
    expect(assignmentSchema.safeParse({ title: 'BT1', maxScore: 100, dueDate: future }).success).toBe(true);
    expect(assignmentSchema.safeParse({ title: 'BT1', maxScore: 101, dueDate: future }).success).toBe(false);
  });
});
