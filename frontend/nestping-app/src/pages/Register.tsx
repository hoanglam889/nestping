import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Lock, Mail, ArrowRight, CircleDot } from 'lucide-react';
import { NestPingLogo } from '@/components/brand/NestPingLogo';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useToast } from '@/components/ui/Toast';
import { register } from '@/services/authService';

export function RegisterPage() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<{
    name?: string;
    email?: string;
    password?: string;
    confirmPassword?: string;
  }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const nextErrors: typeof errors = {};
    if (!name.trim()) nextErrors.name = 'Tên không được để trống.';
    if (!email.trim()) nextErrors.email = 'Email là bắt buộc.';
    if (!password) nextErrors.password = 'Mật khẩu là bắt buộc.';
    if (!confirmPassword) nextErrors.confirmPassword = 'Xác nhận mật khẩu là bắt buộc.';
    if (password && confirmPassword && password !== confirmPassword) {
      nextErrors.confirmPassword = 'Mật khẩu xác nhận không khớp.';
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setIsSubmitting(true);
    setFormError(null);

    try {
      await register(name.trim(), email.trim(), password);
      toast('Đăng ký thành công. Bạn có thể đăng nhập ngay.', 'success');
      navigate('/login', { replace: true });
    } catch (error) {
      const message =
        (error as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Đăng ký thất bại. Vui lòng thử lại.';
      setFormError(message);
      toast(message, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex">
      {/* Brand panel */}
      <aside className="hidden lg:flex lg:w-[44%] xl:w-[48%] flex-col border-r border-border px-10 xl:px-14 py-10">
        <NestPingLogo />

        <div className="flex-1 flex flex-col justify-center gap-8 my-10 max-w-md">
          <div>
            <h1 className="text-[1.75rem] font-semibold leading-[1.2] tracking-[-0.02em] text-text">
              Tạo tài khoản NestPing
            </h1>
            <p className="mt-3 text-[0.8125rem] leading-[1.5] text-muted">
              Bắt đầu theo dõi uptime và latency cho các dịch vụ của bạn trong một console duy nhất.
            </p>
          </div>
        </div>
      </aside>

      {/* Register form */}
      <main className="flex-1 flex flex-col justify-center px-5 sm:px-10 py-10">
        <div className="w-full max-w-[380px] mx-auto">
          <div className="lg:hidden mb-8">
            <NestPingLogo />
          </div>

          <div className="bg-card border border-border rounded-lg p-6 sm:p-7">
            <h2 className="text-xl font-semibold tracking-tight text-text">Tạo tài khoản mới</h2>
            <p className="mt-1.5 text-[0.8125rem] text-muted">
              Điền thông tin để bắt đầu sử dụng NestPing.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
              <Input
                id="register-name"
                type="text"
                label="Họ và tên"
                placeholder="Nguyễn Văn A"
                autoComplete="name"
                disabled={isSubmitting}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                }}
                error={errors.name}
              />

              <Input
                id="register-email"
                type="email"
                label="Email address"
                placeholder="you@company.com"
                autoComplete="email"
                disabled={isSubmitting}
                icon={<Mail className="h-3.5 w-3.5" />}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
                }}
                error={errors.email}
              />

              <Input
                id="register-password"
                type={showPassword ? 'text' : 'password'}
                label="Password"
                placeholder="Enter your password"
                autoComplete="new-password"
                disabled={isSubmitting}
                icon={<Lock className="h-3.5 w-3.5" />}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (errors.password) setErrors((prev) => ({ ...prev, password: undefined }));
                }}
                error={errors.password}
                endAdornment={
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="flex h-7 w-7 items-center justify-center rounded text-muted hover:text-text transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    aria-pressed={showPassword}
                  >
                    {showPassword ? <Lock className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
                  </button>
                }
              />

              <Input
                id="register-confirm-password"
                type={showConfirmPassword ? 'text' : 'password'}
                label="Confirm password"
                placeholder="Re-enter your password"
                autoComplete="new-password"
                disabled={isSubmitting}
                icon={<Lock className="h-3.5 w-3.5" />}
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (errors.confirmPassword)
                    setErrors((prev) => ({ ...prev, confirmPassword: undefined }));
                }}
                error={errors.confirmPassword}
                endAdornment={
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    className="flex h-7 w-7 items-center justify-center rounded text-muted hover:text-text transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                    aria-pressed={showConfirmPassword}
                  >
                    {showConfirmPassword ? <Lock className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
                  </button>
                }
              />

              {formError && (
                <div className="flex items-start gap-2 rounded-md border border-danger/20 bg-danger/5 px-3 py-2 text-xs text-danger">
                  <CircleDot className="h-3.5 w-3.5 flex-shrink-0 mt-px" />
                  <p>{formError}</p>
                </div>
              )}

              <Button type="submit" size="lg" className="w-full mt-1" disabled={isSubmitting}>
                {isSubmitting ? 'Đang đăng ký…' : 'Đăng ký'}
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </form>
          </div>

          <div className="mt-6 flex items-center justify-center gap-2 text-xs text-muted">
            <span>Đã có tài khoản?</span>
            <a
              href="#"
              onClick={(e) => {
                e.preventDefault();
                navigate('/login', { replace: true });
              }}
              className="text-primary hover:underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded"
            >
              Đăng nhập ngay
            </a>
          </div>
        </div>
      </main>
    </div>
  );
}