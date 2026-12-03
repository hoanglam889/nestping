import { cn } from '@/lib/utils';
import { type InputHTMLAttributes, forwardRef, type ReactNode } from 'react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  error?: string;
  label?: string;
  description?: string;
  /** Leading icon rendered inside the field, vertically centered. */
  icon?: ReactNode;
  /** Trailing control rendered inside the field (e.g. password visibility toggle). */
  endAdornment?: ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, error, label, description, id, icon, endAdornment, ...props }, ref) => {
    return (
      <div className="flex flex-col gap-1.5">
        {label && (
          <label htmlFor={id} className="text-xs font-medium text-text">
            {label}
          </label>
        )}
        {description && <p className="text-xs text-muted">{description}</p>}
        <div className="relative">
          {icon && (
            <span
              className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-muted"
              aria-hidden="true"
            >
              {icon}
            </span>
          )}
          <input
            id={id}
            ref={ref}
            className={cn(
              'h-8 w-full rounded-md border bg-background px-3 text-sm text-text placeholder:text-muted',
              'focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-1 focus:ring-offset-background',
              'disabled:opacity-40 disabled:cursor-not-allowed',
              icon && 'pl-8',
              endAdornment && 'pr-9',
              error ? 'border-danger focus:ring-danger' : 'border-border',
              className
            )}
            {...props}
          />
          {endAdornment && (
            <div className="absolute right-1 top-1/2 -translate-y-1/2">
              {endAdornment}
            </div>
          )}
        </div>
        {error && <p className="text-xs text-danger">{error}</p>}
      </div>
    );
  }
);
Input.displayName = 'Input';
