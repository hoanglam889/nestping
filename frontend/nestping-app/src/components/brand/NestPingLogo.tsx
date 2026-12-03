import { cn } from '@/lib/utils';

interface NestPingLogoProps {
  /** Hide the wordmark and show only the radar mark (collapsed sidebar). */
  collapsed?: boolean;
  className?: string;
}

export function NestPingLogo({ collapsed = false, className }: NestPingLogoProps) {
  return (
    <div className={cn('flex items-center gap-2.5 select-none', collapsed && 'justify-center', className)}>
      {/* Logo mark — a stylized radar/ping wave */}
      <div className="relative flex-shrink-0 h-7 w-7">
        <svg viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg" className="h-7 w-7" aria-hidden="true">
          <circle cx="14" cy="14" r="2.5" fill="#22D3EE"/>
          <circle cx="14" cy="14" r="6" stroke="#22D3EE" strokeWidth="1.5" strokeDasharray="3 2" opacity="0.6"/>
          <circle cx="14" cy="14" r="10" stroke="#22D3EE" strokeWidth="1" strokeDasharray="2 3" opacity="0.3"/>
          <path d="M14 4 L14 7" stroke="#22D3EE" strokeWidth="1.5" strokeLinecap="round" opacity="0.8"/>
          <path d="M24 14 L21 14" stroke="#22D3EE" strokeWidth="1.5" strokeLinecap="round" opacity="0.8"/>
        </svg>
      </div>
      {!collapsed && (
        <div>
          <span className="text-sm font-semibold text-text tracking-tight">NestPing</span>
          <span className="block text-[10px] text-muted tracking-widest uppercase leading-none mt-0.5">Monitor</span>
        </div>
      )}
    </div>
  );
}
