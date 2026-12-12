import React, { useEffect, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Bell,
  ChevronDown,
  LogOut,
  Menu,
  Moon,
  Search,
  Settings,
  Sun,
  User,
  CheckCheck,
  X,
  Building,
  Check,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useCompany } from '@/contexts/CompanyContext';
import { useTheme } from '@/contexts/ThemeContext';
import { notificationApi, employeeApi } from '@/api/services';
import { ADMIN_NAV, EMPLOYEE_NAV } from './Sidebar';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/utils/cn';
import { formatRelativeTime, getInitials, resolveAssetUrl } from '@/utils/formatters';
import { useToast } from '@/contexts/ToastContext';

const ADMIN_TOP_PILLS = [
  { label: 'Dashboard', path: '/admin/dashboard' },
  { label: 'Employees', path: '/admin/employees' },
  { label: 'Attendance', path: '/admin/attendance' },
  { label: 'Leaves', path: '/admin/leaves' },
  { label: 'Payroll', path: '/admin/payroll' },
];

const EMPLOYEE_TOP_PILLS = [
  { label: 'Dashboard', path: '/portal/dashboard' },
  { label: 'Attendance', path: '/portal/attendance' },
  { label: 'Leaves', path: '/portal/leaves' },
  { label: 'Payroll', path: '/portal/payroll' },
  { label: 'Documents', path: '/portal/documents' },
];

export function Topbar({ onOpenMobileMenu }) {
  const { user, logout } = useAuth();
  const { company, companies, switchCompany } = useCompany();
  const { theme, toggleTheme } = useTheme();
  const { toast } = useToast();
  const navigate = useNavigate();

  const isAdmin = user?.role === 'ADMIN';
  const navItems = isAdmin ? ADMIN_NAV : EMPLOYEE_NAV;
  const topPills = isAdmin ? ADMIN_TOP_PILLS : EMPLOYEE_TOP_PILLS;

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifOpen, setNotifOpen] = useState(false);

  const [searchExpanded, setSearchExpanded] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [employeeMatches, setEmployeeMatches] = useState([]);

  const fetchNotifications = async () => {
    try {
      const data = await notificationApi.list();
      setNotifications(data.items || []);
      setUnreadCount(data.unreadCount || 0);
    } catch {
      // silent
    }
  };

  useEffect(() => {
    fetchNotifications();
    const timer = setInterval(fetchNotifications, 45000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!searchQuery.trim() || !isAdmin) {
      setEmployeeMatches([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await employeeApi.list({ search: searchQuery.trim(), limit: 5 });
        setEmployeeMatches(res.items || []);
      } catch {
        setEmployeeMatches([]);
      }
    }, 220);
    return () => clearTimeout(timer);
  }, [searchQuery, isAdmin]);

  const moduleMatches = searchQuery.trim()
    ? navItems.filter((item) => item.label.toLowerCase().includes(searchQuery.trim().toLowerCase()))
    : [];

  const handleMarkAllRead = async () => {
    try {
      await notificationApi.markAllRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch (err) {
      toast({ title: 'Failed to update notifications', description: err.message, variant: 'error' });
    }
  };

  const handleNotificationClick = async (notif) => {
    if (!notif.isRead) {
      try {
        await notificationApi.markRead(notif.id);
        setNotifications((prev) => prev.map((n) => (n.id === notif.id ? { ...n, isRead: true } : n)));
        setUnreadCount((c) => Math.max(0, c - 1));
      } catch {
        // ignore
      }
    }
    setNotifOpen(false);
    if (notif.link) navigate(notif.link);
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const fullName = user?.employee
    ? `${user.employee.firstName} ${user.employee.lastName}`
    : user?.email || 'User';

  return (
    <div className="px-4 sm:px-6 pt-3 pb-1 shrink-0 z-30">
      <header className="mx-auto max-w-[1440px] flex h-[60px] items-center justify-between gap-3 rounded-full border border-border/80 bg-card px-3.5 sm:px-5 shadow-card">
        {/* Left: Brand + Mobile Menu */}
        <div className="flex items-center gap-2.5">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="lg:hidden h-9 w-9 bg-muted/70"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
          >
            <Menu className="h-4 w-4" />
          </Button>

          <NavLink
            to={isAdmin ? '/admin/dashboard' : '/portal/dashboard'}
            className="flex items-center gap-2.5"
          >
            <img
              src="/geoplanet-logo.png"
              alt="GeoPlanet Solution Logo"
              className="h-8 w-8 rounded-full object-contain bg-white p-0.5 border border-border/70 shadow-subtle"
            />
            <span className="text-base font-semibold tracking-tight text-foreground">GeoHR</span>
          </NavLink>

          <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-[#CBE4D6] bg-[#EBF5F0] px-3 py-1 text-xs font-semibold text-[#0C7C49]">
            <Building className="h-3.5 w-3.5 shrink-0" />
            <span className="max-w-[180px] truncate">{company?.name || 'GeoPlanet Solution Pvt. Ltd.'}</span>
          </span>
        </div>

        {/* Center: Quixotic Pill Navigation */}
        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-1 rounded-full bg-background p-1 border border-border/50"
        >
          {topPills.map((pill) => (
            <NavLink
              key={pill.path}
              to={pill.path}
              className={({ isActive }) =>
                cn(
                  'rounded-full px-4 py-1.5 text-xs font-medium transition-all duration-150',
                  isActive
                    ? 'bg-card text-foreground shadow-subtle'
                    : 'text-muted-foreground hover:text-foreground'
                )
              }
            >
              {pill.label}
            </NavLink>
          ))}
        </nav>

        {/* Right: Circular Utility Buttons + Avatar */}
        <div className="flex items-center gap-2">
          {/* Expandable Global Search */}
          <div className="relative">
            {searchExpanded ? (
              <div className="flex items-center">
                <div className="relative w-44 sm:w-60">
                  <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                  <Input
                    autoFocus
                    type="search"
                    value={searchQuery}
                    onBlur={() => setTimeout(() => { setSearchExpanded(false); setSearchQuery(''); }, 200)}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={isAdmin ? 'Search employees...' : 'Jump to page...'}
                    className="h-9 pl-8 pr-8 text-xs bg-muted/60"
                  />
                  <button
                    type="button"
                    onMouseDown={() => { setSearchExpanded(false); setSearchQuery(''); }}
                    className="absolute right-2.5 top-2.5 text-muted-foreground hover:text-foreground"
                    aria-label="Close search"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                {searchQuery.trim() ? (
                  <div className="absolute right-0 top-11 z-50 w-72 rounded-2xl border border-border bg-popover p-2 shadow-elevated animate-in fade-in-0 zoom-in-95">
                    {moduleMatches.length === 0 && employeeMatches.length === 0 ? (
                      <p className="px-3 py-2 text-xs text-muted-foreground">No matches found</p>
                    ) : (
                      <div className="space-y-1">
                        {moduleMatches.map((m) => (
                          <button
                            key={m.path}
                            type="button"
                            onMouseDown={() => navigate(m.path)}
                            className="flex w-full items-center justify-between rounded-xl px-3 py-1.5 text-left text-xs hover:bg-[#EBF5F0] hover:text-[#0C7C49]"
                          >
                            <span className="font-medium">{m.label}</span>
                            <span className="text-[10px] text-muted-foreground">Page</span>
                          </button>
                        ))}
                        {employeeMatches.map((emp) => (
                          <button
                            key={emp.id}
                            type="button"
                            onMouseDown={() => navigate(`/admin/employees/${emp.id}`)}
                            className="flex w-full items-center justify-between rounded-xl px-3 py-1.5 text-left text-xs hover:bg-[#EBF5F0] hover:text-[#0C7C49]"
                          >
                            <span className="font-medium">{emp.firstName} {emp.lastName}</span>
                            <span className="text-[10px] font-mono text-muted-foreground">{emp.employeeCode}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ) : null}
              </div>
            ) : (
              <Button
                type="button"
                variant="secondary"
                size="icon"
                className="h-9 w-9 bg-background hover:bg-[#EBF5F0] hover:text-[#0C7C49]"
                onClick={() => setSearchExpanded(true)}
                aria-label="Search"
              >
                <Search className="h-4 w-4" />
              </Button>
            )}
          </div>

          {/* Theme Toggle */}
          <Button
            type="button"
            variant="secondary"
            size="icon"
            className="h-9 w-9 bg-background hover:bg-[#EBF5F0] hover:text-[#0C7C49]"
            onClick={toggleTheme}
            aria-label="Toggle theme"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
          </Button>

          {/* Notifications Bell */}
          <Popover open={notifOpen} onOpenChange={(o) => { setNotifOpen(o); if (o) fetchNotifications(); }}>
            <PopoverTrigger asChild>
              <Button
                type="button"
                variant="secondary"
                size="icon"
                className="relative h-9 w-9 bg-background hover:bg-[#EBF5F0] hover:text-[#0C7C49]"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 ? (
                  <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#0C7C49] ring-2 ring-card" />
                ) : null}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-80 sm:w-96">
              <div className="flex items-center justify-between border-b border-border px-4 py-3">
                <div>
                  <p className="text-sm font-semibold text-foreground">Notifications</p>
                  <p className="text-[11px] text-muted-foreground">{unreadCount} unread updates</p>
                </div>
                {unreadCount > 0 ? (
                  <Button variant="ghost" size="sm" className="h-7 px-2 text-xs text-[#0C7C49]" onClick={handleMarkAllRead}>
                    <CheckCheck className="h-3.5 w-3.5" />
                    Mark all read
                  </Button>
                ) : null}
              </div>
              <div className="max-h-80 overflow-y-auto divide-y divide-border">
                {notifications.length === 0 ? (
                  <p className="px-4 py-8 text-center text-xs text-muted-foreground">You are all caught up.</p>
                ) : (
                  notifications.slice(0, 8).map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => handleNotificationClick(n)}
                      className="flex w-full items-start gap-2.5 px-4 py-3 text-left transition-colors hover:bg-muted/50"
                    >
                      <span
                        className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                          n.isRead ? 'bg-transparent' : 'bg-[#0C7C49]'
                        }`}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium text-foreground">{n.title}</p>
                        <p className="mt-0.5 text-xs text-muted-foreground line-clamp-2">{n.message}</p>
                        <p className="mt-1 text-[10px] text-muted-foreground">{formatRelativeTime(n.createdAt)}</p>
                      </div>
                    </button>
                  ))
                )}
              </div>
              <div className="border-t border-border p-2 text-center">
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full h-7 text-xs text-[#0C7C49]"
                  onClick={() => {
                    setNotifOpen(false);
                    navigate(isAdmin ? '/admin/notifications' : '/portal/notifications');
                  }}
                >
                  View all notifications
                </Button>
              </div>
            </PopoverContent>
          </Popover>

          {/* Avatar Menu */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="flex items-center gap-1.5 rounded-full p-0.5 pr-1.5 hover:bg-muted/70 transition-colors focus:outline-none"
              >
                <Avatar className="h-9 w-9">
                  <AvatarImage src={resolveAssetUrl(user?.employee?.avatarUrl)} alt={fullName} />
                  <AvatarFallback>
                    {getInitials(user?.employee?.firstName, user?.employee?.lastName)}
                  </AvatarFallback>
                </Avatar>
                <ChevronDown className="h-3.5 w-3.5 text-muted-foreground hidden sm:block" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel>
                <p className="text-xs font-semibold text-foreground">{fullName}</p>
                <p className="text-[11px] font-normal text-muted-foreground truncate">{user?.email}</p>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() =>
                  navigate(
                    isAdmin && user?.employee?.id
                      ? `/admin/employees/${user.employee.id}`
                      : '/portal/profile'
                  )
                }
              >
                <User className="h-4 w-4 text-muted-foreground" />
                My Profile
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => navigate(isAdmin ? '/admin/settings' : '/portal/notifications')}>
                <Settings className="h-4 w-4 text-muted-foreground" />
                {isAdmin ? 'Company Settings' : 'Notifications'}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleLogout} className="text-rose-600 focus:text-rose-600">
                <LogOut className="h-4 w-4" />
                Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>
    </div>
  );
}
