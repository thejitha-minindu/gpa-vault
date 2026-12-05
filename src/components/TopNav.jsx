import { useState } from 'react';
import {
  ChevronUp,
  Download,
  Layers,
  LayoutGrid,
  LineChart,
  LogIn,
  LogOut,
  Menu,
  Moon,
  Settings,
  SlidersHorizontal,
  Sun,
  User,
} from 'lucide-react';
import VaultLogo from './VaultLogo';
import { fmt } from '@/utils/gpa';
import { Button } from './ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from './ui/sheet';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from './ui/dropdown-menu';
import { cn } from '@/lib/utils';

const NAV_ITEMS = [
  { value: 'dashboard', label: 'Overview', icon: LayoutGrid },
  { value: 'semesters', label: 'Semesters', icon: Layers },
  { value: 'analytics', label: 'Analytics', icon: LineChart },
  { value: 'whatif', label: 'What-If', icon: SlidersHorizontal },
];

export default function TopNav({
  view,
  setView,
  theme,
  currentUser,
  isGuest,
  onGoogleLogin,
  onLogout,
  onToggleTheme,
  onToggleSettings,
  onExportCSV,
  saveStatus,
  cgpa,
  scale,
  scaleName,
  totalCreds,
  semesterCount,
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const saveMsg = saveStatus?.message;
  const isSaveError = saveMsg?.toLowerCase().includes('failed');
  const statusDotClass = saveStatus?.busy
    ? 'bg-amber-500 animate-pulse'
    : isSaveError
    ? 'bg-red-500'
    : isGuest
    ? 'bg-muted-foreground/60'
    : 'bg-emerald-500';

  const statusLabel =
    saveMsg || (isGuest ? 'Local browser storage' : 'Cloud sync active');

  const handleNav = nextView => {
    setView(nextView);
    setMobileMenuOpen(false);
  };

  const sidebarBody = (
    <div className="flex h-full flex-col justify-between">
      {/* Top: Brand + Navigation */}
      <div className="space-y-6">
        <div className="px-3 pt-1">
          <VaultLogo
            size={24}
            theme={theme}
            onClick={() => handleNav('dashboard')}
          />
        </div>

        <nav aria-label="Primary navigation" className="space-y-0.5 px-2">
          <div className="px-2 pb-1.5 text-[11px] font-medium text-muted-foreground">
            Workspace
          </div>
          {NAV_ITEMS.map(({ value, label, icon: Icon }) => {
            const active = view === value;
            return (
              <button
                key={value}
                type="button"
                onClick={() => handleNav(value)}
                className={cn(
                  'flex w-full items-center justify-between rounded-md px-2.5 py-2 text-[13px] font-medium transition-colors',
                  active
                    ? 'bg-accent text-foreground'
                    : 'text-muted-foreground hover:bg-accent/50 hover:text-foreground'
                )}
              >
                <span className="inline-flex items-center gap-2.5">
                  <Icon
                    className={cn(
                      'h-4 w-4',
                      active ? 'text-foreground' : 'text-muted-foreground'
                    )}
                  />
                  {label}
                </span>
                {value === 'semesters' && semesterCount > 0 && (
                  <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                    {semesterCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Quiet Live CGPA Readout */}
        <div className="mx-3 rounded-lg border border-border bg-background/60 p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-muted-foreground">
              Cumulative GPA
            </span>
            <span className="text-[11px] text-muted-foreground">{scaleName}</span>
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="font-mono text-2xl font-semibold tracking-tight text-foreground tabular-nums">
              {fmt(cgpa)}
            </span>
            <span className="font-mono text-xs text-muted-foreground tabular-nums">
              / {scale.max}
            </span>
          </div>
          <div className="flex items-center justify-between border-t border-border pt-2 text-[11px] text-muted-foreground">
            <span className="tabular-nums">{totalCreds || 0} GPA credits</span>
            <span className="inline-flex items-center gap-1.5 truncate max-w-[115px]">
              <span className={cn('h-1.5 w-1.5 rounded-full shrink-0', statusDotClass)} />
              <span className="truncate">{statusLabel}</span>
            </span>
          </div>
        </div>
      </div>

      {/* Bottom: Utilities & Account */}
      <div className="space-y-1 border-t border-border px-2 pt-3">
        <button
          type="button"
          onClick={() => {
            onExportCSV();
            setMobileMenuOpen(false);
          }}
          className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-[13px] text-muted-foreground transition-colors hover:bg-accent/50 hover:text-foreground"
        >
          <Download className="h-3.5 w-3.5" />
          Export CSV
        </button>

        <button
          type="button"
          onClick={() => {
            onToggleSettings();
            setMobileMenuOpen(false);
          }}
          className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-[13px] text-muted-foreground transition-colors hover:bg-accent/50 hover:text-foreground"
        >
          <Settings className="h-3.5 w-3.5" />
          Settings
        </button>

        <button
          type="button"
          onClick={onToggleTheme}
          className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-[13px] text-muted-foreground transition-colors hover:bg-accent/50 hover:text-foreground"
        >
          {theme.isDark ? (
            <>
              <Sun className="h-3.5 w-3.5" />
              Light mode
            </>
          ) : (
            <>
              <Moon className="h-3.5 w-3.5" />
              Dark mode
            </>
          )}
        </button>

        {currentUser && (
          <div className="pt-1.5">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="flex w-full items-center justify-between gap-2 rounded-md border border-border bg-background/60 px-2.5 py-2 text-left transition-colors hover:bg-accent/60"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-secondary text-foreground">
                      <User className="h-3.5 w-3.5" />
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-xs font-medium text-foreground">
                        {isGuest
                          ? 'Guest'
                          : currentUser.email?.split('@')[0] ||
                            currentUser.username ||
                            'Account'}
                      </div>
                      <div className="truncate text-[10px] text-muted-foreground">
                        {isGuest ? 'Local only' : currentUser.email || 'Synced'}
                      </div>
                    </div>
                  </div>
                  <ChevronUp className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent side="top" align="start" className="w-52">
                <DropdownMenuLabel className="font-normal">
                  <div className="text-xs font-medium text-foreground">
                    {isGuest ? 'Guest Session' : 'Signed In'}
                  </div>
                  <div className="text-[11px] text-muted-foreground truncate">
                    {isGuest ? 'Stored in this browser' : currentUser.email}
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                {isGuest && onGoogleLogin && (
                  <DropdownMenuItem onClick={onGoogleLogin}>
                    <LogIn className="h-3.5 w-3.5" />
                    Sign in with Google
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem
                  onClick={onLogout}
                  className="text-destructive focus:text-destructive"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  {isGuest ? 'Exit guest mode' : 'Sign out'}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Left Sidebar */}
      <aside className="hidden lg:flex lg:w-[238px] lg:shrink-0 lg:flex-col lg:sticky lg:top-0 lg:h-screen border-r border-border bg-card/60 py-4">
        {sidebarBody}
      </aside>

      {/* Mobile / Tablet Sticky Header */}
      <header className="lg:hidden sticky top-0 z-40 flex h-13 items-center justify-between gap-2 border-b border-border bg-card/90 px-4 py-2.5 backdrop-blur-md">
        <div className="flex items-center gap-2.5">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open navigation menu"
          >
            <Menu className="h-4 w-4" />
          </Button>
          <VaultLogo size={22} theme={theme} onClick={() => handleNav('dashboard')} />
        </div>

        <div className="flex items-center gap-2">
          <div className="rounded-md border border-border bg-background px-2 py-1 font-mono text-xs font-medium tabular-nums text-foreground">
            {fmt(cgpa)}{' '}
            <span className="text-muted-foreground font-normal">/ {scale.max}</span>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={onToggleSettings}
            aria-label="Open settings"
          >
            <Settings className="h-4 w-4" />
          </Button>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <SheetContent side="left" className="w-[268px] p-4">
          <SheetHeader className="sr-only">
            <SheetTitle>Navigation</SheetTitle>
          </SheetHeader>
          {sidebarBody}
        </SheetContent>
      </Sheet>
    </>
  );
}
