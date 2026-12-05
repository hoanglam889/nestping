import { Search, Bell, LogOut } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MobileMenuButton } from './AppSidebar';
import { cn } from '@/lib/utils';
import { useAuthUser } from '@/hooks/useAuthUser';

interface AppHeaderProps {
  onMobileMenuOpen: () => void;
  breadcrumb?: string;
}

export function AppHeader({ onMobileMenuOpen, breadcrumb }: AppHeaderProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const navigate = useNavigate();
  const { user, logout } = useAuthUser();

  const initials = (user?.name ?? 'U')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <header className="sticky top-0 z-30 h-12 flex items-center px-4 md:px-6 gap-3 bg-background border-b border-border">
      {/* Mobile menu */}
      <MobileMenuButton onClick={onMobileMenuOpen} />

      {/* Breadcrumb */}
      {breadcrumb && (
        <div className="hidden sm:flex items-center gap-2 text-sm">
          <span className="text-muted">NestPing</span>
          <span className="text-border">/</span>
          <span className="text-text font-medium">{breadcrumb}</span>
        </div>
      )}

      <div className="flex-1" />

      {/* Search */}
      <div className="flex items-center gap-1">
        {searchOpen ? (
          <input
            autoFocus
            type="search"
            placeholder="Search monitors, incidents..."
            className={cn(
              'h-7 w-56 rounded-md border border-border bg-card px-3 text-xs text-text placeholder:text-muted',
              'focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-1 focus:ring-offset-background',
            )}
            onBlur={() => setSearchOpen(false)}
          />
        ) : (
          <button
            onClick={() => setSearchOpen(true)}
            className="p-1.5 rounded-md text-muted hover:text-text hover:bg-border/50 transition-colors"
            aria-label="Search"
          >
            <Search className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Notifications */}
      <div className="relative">
        <button
          className="p-1.5 rounded-md text-muted hover:text-text hover:bg-border/50 transition-colors relative"
          aria-label="Notifications — 2 unread"
        >
          <Bell className="h-4 w-4" />
          <span className="absolute top-1 right-1 h-1.5 w-1.5 rounded-full bg-danger" aria-hidden />
        </button>
      </div>

      {/* User menu */}
      <div className="flex items-center gap-1">
        <div className="hidden sm:flex flex-col items-end leading-tight mr-1">
          <span className="text-xs font-medium text-text max-w-[140px] truncate">
            {user?.name ?? 'Guest'}
          </span>
          <span className="text-[10px] text-muted max-w-[140px] truncate">
            {user?.email ?? ''}
          </span>
        </div>
        <div className="h-5 w-5 rounded-full bg-primary/20 flex items-center justify-center">
          <span className="text-[9px] font-semibold text-primary">{initials || 'U'}</span>
        </div>
        <button
          onClick={handleLogout}
          className="flex h-7 w-7 items-center justify-center rounded-md text-muted hover:text-danger hover:bg-danger/10 transition-colors"
          aria-label="Sign out"
          title="Sign out"
        >
          <LogOut className="h-3.5 w-3.5" />
        </button>
      </div>
    </header>
  );
}
