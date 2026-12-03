import { useState, type FormEvent } from 'react';
import {
  Eye, EyeOff, Lock, Mail, Info, ArrowRight, CircleDot
} from 'lucide-react';
import { NestPingLogo } from '@/components/brand/NestPingLogo';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { formatResponseTime } from '@/lib/utils';

type EndpointStatus = 'operational' | 'degraded';

interface EndpointRow {
  name: string;
  status: EndpointStatus;
  responseTime: number;
  uptime: number;
}

/** Sample telemetry shown in the brand panel — synthetic preview data. */
const endpoints: EndpointRow[] = [
  { name: 'api.nestping.io', status: 'operational', responseTime: 142, uptime: 99.98 },
  { name: 'app.nestping.io', status: 'operational', responseTime: 218, uptime: 99.94 },
  { name: 'billing-gateway', status: 'degraded', responseTime: 1240, uptime: 99.21 },
  { name: 'auth.nestping.io', status: 'operational', responseTime: 187, uptime: 99.97 },
  { name: 'status.nestping.io', status: 'operational', responseTime: 96, uptime: 100 },
];

function StatusDot({ status }: { status: EndpointStatus }) {
  return (
    <span
      className={`h-1.5 w-1.5 rounded-full ${status === 'operational' ? 'bg-success' : 'bg-warning'}`}
      aria-hidden="true"
    />
  );
}


export function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    // TODO: gọi API đăng nhập tại đây.
    // Gợi ý: await authService.login({ email, password, remember })
    // rồi điều hướng bằng navigate('/') hoặc lưu token qua authService.
    const nextErrors: typeof errors = {};
    if (!email.trim()) nextErrors.email = 'Email is required.';
    if (!password) nextErrors.password = 'Password is required.';
    setErrors(nextErrors);
  };

  return (
    <div className="min-h-screen bg-background flex">
      {/* Brand + telemetry panel */}
      <aside className="hidden lg:flex lg:w-[44%] xl:w-[48%] flex-col border-r border-border px-10 xl:px-14 py-10">
        <NestPingLogo />

        <div className="flex-1 flex flex-col justify-center gap-8 my-10 max-w-md">
          <div>
            <h1 className="text-[1.75rem] font-semibold leading-[1.2] tracking-[-0.02em] text-text">
              Every service you run, checked every 60 seconds.
            </h1>
            <p className="mt-3 text-[0.8125rem] leading-[1.5] text-muted">
              Uptime, latency, and incident timelines for your APIs and websites — in one console.
            </p>
          </div>

          <div>
            <div className="bg-card border border-border rounded-lg overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-border">
              <span className="text-[0.6875rem] font-medium uppercase tracking-[0.05em] text-muted">
                Endpoint health
              </span>
              <span className="flex items-center gap-1.5 text-[0.6875rem] text-success">
                <StatusDot status="operational" />
                4 of 5 operational
              </span>
            </div>

            <div className="px-4 py-2 border-b border-border grid grid-cols-[1fr_auto_auto] gap-4 text-[0.6875rem] font-medium uppercase tracking-[0.05em] text-muted">
              <span>Endpoint</span>
              <span className="text-right">Response</span>
              <span className="text-right">Uptime</span>
            </div>

            <ul role="list">
              {endpoints.map((endpoint) => (
                <li
                  key={endpoint.name}
                  className="flex items-center justify-between gap-4 px-4 py-2.5 border-b border-border last:border-b-0"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <StatusDot status={endpoint.status} />
                    <span className="text-sm text-text truncate">{endpoint.name}</span>
                  </span>
                  <span className="tabular text-xs text-muted w-16 text-right">
                    {formatResponseTime(endpoint.responseTime)}
                  </span>
                  <span className="tabular text-xs text-muted w-16 text-right">
                    {endpoint.uptime.toFixed(2)}%
                  </span>
                </li>
              ))}
            </ul>
            </div>

            <p className="mt-3 text-[0.6875rem] text-muted">
              Preview telemetry — synthetic sample data.
            </p>
          </div>
        </div>
      </aside>

      {/* Login form */}
      <main className="flex-1 flex flex-col justify-center px-5 sm:px-10 py-10">
        <div className="w-full max-w-[380px] mx-auto">
          <div className="lg:hidden mb-8">
            <NestPingLogo />
          </div>

          <div className="bg-card border border-border rounded-lg p-6 sm:p-7">
            <h2 className="text-xl font-semibold tracking-tight text-text">Sign in to NestPing</h2>
            <p className="mt-1.5 text-[0.8125rem] text-muted">
              Access your monitors, incidents, and status pages.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
              <Input
                id="login-email"
                type="email"
                label="Email address"
                placeholder="you@company.com"
                autoComplete="email"
                icon={<Mail className="h-3.5 w-3.5" />}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
                }}
                error={errors.email}
              />

              <Input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                label="Password"
                placeholder="Enter your password"
                autoComplete="current-password"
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
                    {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  </button>
                }
              />

              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 text-xs text-muted cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                    className="h-3.5 w-3.5 accent-primary rounded cursor-pointer"
                  />
                  Remember me
                </label>
                <a
                  href="#"
                  onClick={(e) => e.preventDefault()}
                  className="text-xs text-primary hover:underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded"
                >
                  Forgot password?
                </a>
              </div>

              <Button type="submit" size="lg" className="w-full mt-1">
                Sign in
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </form>
          </div>

          <div className="mt-4 flex items-start gap-2 px-1 text-[0.6875rem] leading-[1.5] text-muted">
            <Info className="h-3.5 w-3.5 flex-shrink-0 mt-px text-primary" />
            <p>
              Interface preview — the sign-in endpoint is not connected yet.
            </p>
          </div>

          <div className="mt-6 flex items-center justify-center gap-2 text-xs text-muted">
            <span>No workspace yet?</span>
            <a
              href="#"
              onClick={(e) => e.preventDefault()}
              className="inline-flex items-center gap-1 text-primary hover:underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded"
            >
              Create one
              <ArrowRight className="h-3 w-3" />
            </a>
          </div>

          <p className="mt-8 flex items-center justify-center gap-1.5 text-[0.6875rem] text-muted">
            <CircleDot className="h-3 w-3 text-success" />
            Monitoring engine online
          </p>
        </div>
      </main>
    </div>
  );
}




