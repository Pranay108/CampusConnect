import React, { useEffect, useRef, useState } from 'react';
import {
  LayoutDashboard,
  Bot,
  FilePlus2,
  ClipboardList,
  GitBranch,
  Building2,
  ShieldAlert,
  BookOpen,
  BarChart3,
  GraduationCap,
  PanelLeftClose,
  PanelLeftOpen,
  ChevronDown,
  LogOut,
  Settings,
  SlidersHorizontal,
  HelpCircle,
  User,
  X,
} from 'lucide-react';
import type { NavId } from '../types/navigation';
import type { AuthAccount } from '../services/auth';
import {
  maskEmail,
  maskInitials,
  maskProfileSubtitle,
  maskStudentId,
  maskStudentName,
} from '../utils/privacyMask';

export interface NavItem {
  id: NavId;
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'ai-assistant', label: 'AI Student Assistant', icon: Bot },
  { id: 'submit-request', label: 'Submit a Request', icon: FilePlus2 },
  { id: 'my-complaints', label: 'My Complaints', icon: ClipboardList },
  { id: 'smart-triage', label: 'Smart Triage & Routing', icon: GitBranch },
  { id: 'department-portal', label: 'Department Portal', icon: Building2 },
  { id: 'anonymous-reporting', label: 'Anonymous Reporting', icon: ShieldAlert },
  { id: 'knowledge-hub', label: 'Knowledge Hub', icon: BookOpen },
  { id: 'analytics', label: 'Analytics & Insights', icon: BarChart3 },
];

interface SidebarProps {
  activeNav: NavId;
  onSelectNav: (id: NavId) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  pendingCount: number;
  triageCount: number;
  anonymousMode: boolean;
  currentUser: AuthAccount;
  onLogout: () => void;
}

const STUDENT_NAV_IDS: NavId[] = [
  'dashboard',
  'ai-assistant',
  'submit-request',
  'my-complaints',
  'anonymous-reporting',
  'knowledge-hub',
];

const DEPARTMENT_NAV_IDS: NavId[] = [
  'department-portal',
  'smart-triage',
  'knowledge-hub',
  'analytics',
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeNav,
  onSelectNav,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  pendingCount,
  triageCount,
  anonymousMode,
  currentUser,
  onLogout,
}) => {
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [profileActionMsg, setProfileActionMsg] = useState<string | null>(null);
  const desktopProfileRef = useRef<HTMLDivElement>(null);
  const mobileProfileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      const inDesktop = desktopProfileRef.current?.contains(target);
      const inMobile = mobileProfileRef.current?.contains(target);
      if (!inDesktop && !inMobile) {
        setProfileMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setProfileMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const getBadge = (id: NavId): number | undefined => {
    if (id === 'my-complaints' && pendingCount > 0) return pendingCount;
    if (id === 'smart-triage' && triageCount > 0) return triageCount;
    return undefined;
  };

  const handleNavClick = (id: NavId) => {
    onSelectNav(id);
    onCloseMobile();
  };

  const triggerProfileAction = (label: string) => {
    setProfileActionMsg(label);
    setProfileMenuOpen(false);
    setTimeout(() => setProfileActionMsg(null), 2200);
  };

  const visibleNavItems = NAV_ITEMS.filter((item) =>
    currentUser.role === 'department'
      ? DEPARTMENT_NAV_IDS.includes(item.id)
      : STUDENT_NAV_IDS.includes(item.id)
  );

  const renderSidebarBody = (isMobile: boolean) => {
    const isCollapsed = !isMobile && collapsed;
    const shouldMask = anonymousMode && currentUser.role === 'student';
    const displayName = maskStudentName(currentUser.name, shouldMask);
    const displayInitials = maskInitials(currentUser.initials, shouldMask);
    const displaySubtitle = maskProfileSubtitle(currentUser.subtitle, shouldMask);
    const displayId = maskStudentId(currentUser.studentId, shouldMask);
    const displayEmail = maskEmail(currentUser.email, shouldMask);

    return (
      <div className="cc-theme-transition flex h-full flex-col bg-[var(--cc-sidebar-bg)] text-white select-none">
        {/* Top Brand Section */}
        <div
          className={`flex h-[76px] shrink-0 items-center transition-all duration-200 ${
            isCollapsed ? 'justify-center px-2' : 'justify-between px-5'
          }`}
        >
          <button
            type="button"
            onClick={() => handleNavClick('dashboard')}
            className="flex items-center gap-3 text-left focus:outline-none group min-w-0"
            title="CampusConnect"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-[#073B32] shadow-xs transition-transform duration-150 group-hover:scale-[1.03]">
              <GraduationCap className="h-5 w-5" strokeWidth={2} />
            </div>
            {!isCollapsed && (
              <div className="min-w-0">
                <p className="truncate text-[16px] font-semibold tracking-tight text-white">
                  CampusConnect
                </p>
                <p className="truncate text-[11px] font-normal text-white/65">
                  Connect · Support · Grow
                </p>
              </div>
            )}
          </button>

          {isMobile ? (
            <button
              type="button"
              onClick={onCloseMobile}
              className="rounded-lg p-1.5 text-white/70 hover:bg-white/10 hover:text-white transition-colors"
              aria-label="Close navigation"
            >
              <X className="h-5 w-5" />
            </button>
          ) : (
            !isCollapsed && (
              <button
                type="button"
                onClick={onToggleCollapse}
                className="rounded-lg p-1.5 text-white/60 hover:bg-white/10 hover:text-white transition-colors"
                aria-label="Collapse sidebar"
                title="Collapse sidebar"
              >
                <PanelLeftClose className="h-4 w-4" />
              </button>
            )
          )}
        </div>

        {/* Expand button when collapsed on desktop */}
        {isCollapsed && (
          <div className="flex justify-center pb-2">
            <button
              type="button"
              onClick={onToggleCollapse}
              className="rounded-lg p-2 text-white/70 hover:bg-white/10 hover:text-white transition-colors"
              aria-label="Expand sidebar"
              title="Expand sidebar"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Navigation Menu */}
        <nav
          className="flex-1 overflow-y-auto px-3.5 py-2 space-y-1"
          aria-label="Primary Navigation"
        >
          {visibleNavItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeNav === item.id;
            const badge = getBadge(item.id);

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                title={isCollapsed ? item.label : undefined}
                aria-current={isActive ? 'page' : undefined}
                className={`group relative flex w-full items-center rounded-[var(--cc-radius-md)] text-[13.5px] font-medium transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/40 ${
                  isCollapsed
                    ? 'justify-center px-2 py-2.5'
                    : 'justify-between px-3.5 py-2.5'
                } ${
                  isActive
                    ? 'bg-[var(--cc-sidebar-active)] text-white'
                    : 'text-white/75 hover:bg-white/8 hover:text-white'
                }`}
              >
                {isActive && !isCollapsed && (
                  <span
                    aria-hidden="true"
                    className="absolute left-1.5 top-1/2 h-4 w-[3px] -translate-y-1/2 rounded-full bg-[#A9B9A7]"
                  />
                )}
                <div
                  className={`flex items-center min-w-0 ${
                    isCollapsed ? 'justify-center' : 'gap-3 pl-1'
                  }`}
                >
                  <Icon
                    className={`h-[18px] w-[18px] shrink-0 transition-colors duration-150 ${
                      isActive
                        ? 'text-white'
                        : 'text-white/70 group-hover:text-white'
                    }`}
                    strokeWidth={isActive ? 2 : 1.75}
                  />
                  {!isCollapsed && (
                    <span className="truncate">{item.label}</span>
                  )}
                </div>

                {!isCollapsed && badge !== undefined && (
                  <span className="ml-2 inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#26785B] px-1.5 text-[11px] font-semibold text-white">
                    {badge}
                  </span>
                )}

                {isCollapsed && badge !== undefined && (
                  <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-[#26785B] ring-2 ring-[#073B32]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom Profile Section */}
        <div
          ref={isMobile ? mobileProfileRef : desktopProfileRef}
          className="relative shrink-0 p-3.5"
        >
          {profileActionMsg && !isCollapsed && (
            <div className="mb-2 rounded-lg bg-[#155B49] px-3 py-1.5 text-[11px] font-medium text-white/95">
              {profileActionMsg}
            </div>
          )}

          {profileMenuOpen && !isCollapsed && (
            <div
              role="menu"
              className="cc-theme-transition absolute bottom-[76px] left-3.5 right-3.5 z-40 rounded-xl border border-[var(--cc-border)] bg-[var(--cc-card-bg)] p-1.5 text-[var(--cc-text)] shadow-lg"
            >
              <div className="px-3 py-2 border-b border-[var(--cc-border)]">
                <p className="text-xs font-semibold text-[var(--cc-text)]">
                  {displayName}
                </p>
                <p className="text-[11px] text-[var(--cc-text-muted)]">
                  {displayId} • {displayEmail}
                </p>
              </div>
              <div className="py-1 space-y-0.5">
                <button
                  type="button"
                  role="menuitem"
                  onClick={() =>
                    triggerProfileAction(`Student ID: ${displayId} • Active`)
                  }
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-[var(--cc-text)] hover:bg-[var(--cc-surface-subtle)] transition-colors"
                >
                  <User className="h-3.5 w-3.5 text-[var(--cc-text-muted)]" />
                  <span>Profile Information</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => triggerProfileAction('Account settings opened')}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-[var(--cc-text)] hover:bg-[var(--cc-surface-subtle)] transition-colors"
                >
                  <Settings className="h-3.5 w-3.5 text-[var(--cc-text-muted)]" />
                  <span>Account Settings</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => triggerProfileAction('Notification preferences saved')}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-[var(--cc-text)] hover:bg-[var(--cc-surface-subtle)] transition-colors"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5 text-[var(--cc-text-muted)]" />
                  <span>Preferences</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setProfileMenuOpen(false);
                    handleNavClick('knowledge-hub');
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-[var(--cc-text)] hover:bg-[var(--cc-surface-subtle)] transition-colors"
                >
                  <HelpCircle className="h-3.5 w-3.5 text-[var(--cc-text-muted)]" />
                  <span>Help & Support</span>
                </button>
              </div>
              <div className="border-t border-[var(--cc-border)] pt-1">
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setProfileMenuOpen(false);
                    onCloseMobile();
                    onLogout();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-[#A62B21] hover:bg-[#FCEAE7]/60 transition-colors"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Logout</span>
                </button>
              </div>
            </div>
          )}

          <div className={`flex items-center gap-2 ${isCollapsed ? 'flex-col' : ''}`}>
            <button
              type="button"
              onClick={() => !isCollapsed && setProfileMenuOpen((prev) => !prev)}
              title={isCollapsed ? `${displayName} • ${displaySubtitle}` : undefined}
              aria-expanded={profileMenuOpen}
              className={`flex flex-1 min-w-0 items-center rounded-xl border border-white/10 bg-white/6 p-2.5 text-left transition-colors hover:bg-white/10 ${
                isCollapsed ? 'justify-center w-full' : 'justify-between gap-2.5'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/25 bg-[var(--cc-sidebar-active)] text-xs font-semibold text-white">
                  {displayInitials}
                </div>
                {!isCollapsed && (
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-semibold text-white">
                      {displayName}
                    </p>
                    <p className="truncate text-[11px] text-white/65">
                      {displaySubtitle}
                    </p>
                  </div>
                )}
              </div>
              {!isCollapsed && (
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-white/65 transition-transform duration-150 ${
                    profileMenuOpen ? 'rotate-180' : ''
                  }`}
                />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setProfileMenuOpen(false);
                onCloseMobile();
                onLogout();
              }}
              title="Logout"
              aria-label="Logout"
              className={`flex shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/8 text-white/85 transition-colors hover:bg-[#A62B21] hover:border-[#A62B21] hover:text-white ${
                isCollapsed ? 'w-full p-2.5' : 'h-[54px] w-10'
              }`}
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Fixed Desktop Sidebar (~280px expanded, 76px collapsed) */}
      <aside
        className={`hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block transition-all duration-200 ease-out ${
          collapsed ? 'lg:w-[76px]' : 'lg:w-[280px]'
        }`}
      >
        {renderSidebarBody(false)}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      <div
        className={`fixed inset-0 z-50 lg:hidden transition-opacity duration-200 ${
          mobileOpen
            ? 'pointer-events-auto opacity-100'
            : 'pointer-events-none opacity-0'
        }`}
        aria-hidden={!mobileOpen}
      >
        <div
          className="fixed inset-0 bg-[#17212B]/40 backdrop-blur-[1px]"
          onClick={onCloseMobile}
        />
        <aside
          className={`fixed inset-y-0 left-0 w-[280px] max-w-[85vw] transition-transform duration-200 ease-out ${
            mobileOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          {renderSidebarBody(true)}
        </aside>
      </div>
    </>
  );
};
