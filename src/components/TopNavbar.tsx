import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  BookOpen,
  EyeOff,
  FileText,
  Menu,
  Search,
  Shield,
  Sparkles,
  X,
} from 'lucide-react';
import type { NavId, SupportRequest } from '../types/navigation';
import type { UserRole } from '../services/auth';
import { KNOWLEDGE_ARTICLES } from '../data/mockData';
import { NAV_ITEMS } from './Sidebar';
import { maskPiiInText } from '../utils/privacyMask';

interface TopNavbarProps {
  activeNav: NavId;
  userRole?: UserRole;
  requests: SupportRequest[];
  anonymousMode: boolean;
  onToggleAnonymousMode: () => void;
  onOpenMobileMenu: () => void;
  onNavigate: (id: NavId) => void;
  onSelectRequest: (id: string) => void;
}

const PAGE_SUBTITLES: Record<NavId, string> = {
  dashboard: 'Overview of student requests, pending cases, and priority alerts.',
  'ai-assistant': 'Describe your concern for instant policy guidance and intelligent routing.',
  'submit-request': 'Submit a new complaint or support request via text, voice, or document.',
  'my-complaints': 'View and track all submitted complaints with real-time status updates.',
  'smart-triage': 'AI categorization, urgency detection, and automatic department assignment.',
  'department-portal': 'Manage assigned requests, respond to students, and update resolutions.',
  'anonymous-reporting': 'Zero-metadata confidential reporting channel for sensitive concerns.',
  'knowledge-hub': 'AI-powered search across college policies, scholarships, and FAQs.',
  analytics: 'Complaint trends, department performance, and institutional insights.',
};

interface NotificationItem {
  id: string;
  title: string;
  detail: string;
  time: string;
  unread: boolean;
  targetNav: NavId;
  requestId?: string;
}

const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'n1',
    title: 'Department Response • REQ-7482',
    detail: 'Meera Nair (Financial Aid) placed a 7-day late-fee hold on your ledger.',
    time: '18 mins ago',
    unread: true,
    targetNav: 'my-complaints',
    requestId: 'REQ-7482',
  },
  {
    id: 'n2',
    title: 'Pending Action • REQ-7425',
    detail: 'Confirm alternate AI402 Lab slot (Nov 19, 10:00 AM) with Controller of Exams.',
    time: '4 hours ago',
    unread: true,
    targetNav: 'my-complaints',
    requestId: 'REQ-7425',
  },
  {
    id: 'n3',
    title: 'AI Triage Update • REQ-7420',
    detail: 'Library Services queued your IEEE Xplore remote VPN token.',
    time: '6 hours ago',
    unread: false,
    targetNav: 'my-complaints',
    requestId: 'REQ-7420',
  },
  {
    id: 'n4',
    title: 'Announcement • Fall Exam Guidelines',
    detail: 'Updated medical leave make-up exam policy (KB-101) published.',
    time: 'Yesterday',
    unread: false,
    targetNav: 'knowledge-hub',
  },
];

export const TopNavbar: React.FC<TopNavbarProps> = ({
  activeNav,
  userRole = 'student',
  requests,
  anonymousMode,
  onToggleAnonymousMode,
  onOpenMobileMenu,
  onNavigate,
  onSelectRequest,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState(INITIAL_NOTIFICATIONS);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  const currentItem = NAV_ITEMS.find((item) => item.id === activeNav);
  const unreadCount = notifications.filter((n) => n.unread).length;

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
        setSearchFocused(true);
      }
      if (e.key === 'Escape') {
        setSearchFocused(false);
        setNotifOpen(false);
        setMobileSearchOpen(false);
      }
    };
    const handleClickOutside = (e: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target as Node)
      ) {
        setSearchFocused(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return { reqs: [], articles: [] };
    const reqs = requests
      .filter(
        (r) =>
          r.id.toLowerCase().includes(q) ||
          r.title.toLowerCase().includes(q) ||
          r.department.toLowerCase().includes(q)
      )
      .slice(0, 4);
    const articles = KNOWLEDGE_ARTICLES.filter(
      (a) =>
        a.id.toLowerCase().includes(q) ||
        a.title.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q)
    ).slice(0, 3);
    return { reqs, articles };
  }, [searchQuery, requests]);

  const handleNotificationClick = (n: NotificationItem) => {
    setNotifications((prev) =>
      prev.map((item) => (item.id === n.id ? { ...item, unread: false } : item))
    );
    setNotifOpen(false);
    if (n.requestId) onSelectRequest(n.requestId);
    onNavigate(n.targetNav);
  };

  return (
    <header className="cc-theme-transition sticky top-0 z-20 flex h-[76px] shrink-0 items-center justify-between gap-3 border-b border-[var(--cc-border)] bg-[var(--cc-bg)]/95 px-4 sm:px-8 backdrop-blur-xs">
      {/* Left: Mobile Menu + Dynamic Page Info */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="cc-theme-transition inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--cc-border)] bg-[var(--cc-card-bg)] text-[var(--cc-text)] hover:opacity-85 lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="min-w-0">
          <h1 className="truncate text-[17px] font-semibold tracking-tight text-[var(--cc-text)]">
            {currentItem?.label}
          </h1>
          <p className="hidden md:block truncate text-xs text-[var(--cc-text-muted)]">
            {PAGE_SUBTITLES[activeNav]}
          </p>
        </div>
      </div>

      {/* Right: Global Search + Ask AI + Notification Bell + Anonymous Toggle */}
      <div className="flex items-center gap-2 sm:gap-2.5">
        {/* Desktop Global Search */}
        <div ref={searchContainerRef} className="relative hidden sm:block">
          <div className="cc-theme-transition flex h-10 w-[220px] xl:w-[300px] items-center gap-2 rounded-xl border border-[var(--cc-border)] bg-[var(--cc-card-bg)] px-3 focus-within:border-[var(--cc-primary)]">
            <Search className="h-4 w-4 shrink-0 text-[var(--cc-text-muted)]" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onFocus={() => setSearchFocused(true)}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSearchFocused(true);
              }}
              placeholder="Search policies, cases..."
              className="w-full bg-transparent text-xs text-[var(--cc-text)] placeholder-[var(--cc-text-muted)] focus:outline-none"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="text-[var(--cc-text-muted)] hover:text-[var(--cc-text)]"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : (
              <kbd className="shrink-0 rounded-md border border-[var(--cc-border)] bg-[var(--cc-surface-subtle)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--cc-text-muted)]">
                ⌘ K
              </kbd>
            )}
          </div>

          {searchFocused && searchQuery.trim() && (
            <div className="cc-theme-transition absolute right-0 mt-2 w-[360px] rounded-xl border border-[var(--cc-border)] bg-[var(--cc-card-bg)] p-2 shadow-lg">
              {searchResults.reqs.length === 0 &&
              searchResults.articles.length === 0 ? (
                <p className="px-3 py-4 text-center text-xs text-[var(--cc-text-muted)]">
                  No matching requests or policies found.
                </p>
              ) : (
                <div className="space-y-2">
                  {searchResults.reqs.length > 0 && (
                    <div>
                      <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--cc-text-muted)]">
                        Student Requests
                      </p>
                      {searchResults.reqs.map((r) => (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => {
                            setSearchFocused(false);
                            setSearchQuery('');
                            onSelectRequest(r.id);
                            onNavigate('my-complaints');
                          }}
                          className="flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left hover:bg-[var(--cc-surface-subtle)] transition-colors"
                        >
                          <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--cc-primary)]" />
                          <div className="min-w-0">
                            <p className="truncate text-xs font-medium text-[var(--cc-text)]">
                              <span className="font-mono text-[var(--cc-text-muted)]">
                                {r.id}
                              </span>{' '}
                              · {maskPiiInText(r.title, anonymousMode)}
                            </p>
                            <p className="truncate text-[11px] text-[var(--cc-text-muted)]">
                              {r.department}
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}

                  {searchResults.articles.length > 0 && (
                    <div>
                      <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--cc-text-muted)]">
                        Knowledge Hub Policies
                      </p>
                      {searchResults.articles.map((a) => (
                        <button
                          key={a.id}
                          type="button"
                          onClick={() => {
                            setSearchFocused(false);
                            setSearchQuery('');
                            onNavigate('knowledge-hub');
                          }}
                          className="flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left hover:bg-[var(--cc-surface-subtle)] transition-colors"
                        >
                          <BookOpen className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--cc-primary)]" />
                          <div className="min-w-0">
                            <p className="truncate text-xs font-medium text-[var(--cc-text)]">
                              {a.title}
                            </p>
                            <p className="truncate text-[11px] text-[var(--cc-text-muted)]">
                              {a.category} · {a.id}
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Mobile Compact Search Trigger */}
        <button
          type="button"
          onClick={() => setMobileSearchOpen((prev) => !prev)}
          className="cc-theme-transition inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--cc-border)] bg-[var(--cc-card-bg)] text-[var(--cc-text)] sm:hidden"
          aria-label="Search"
        >
          <Search className="h-4 w-4" />
        </button>

        {/* Ask AI Button (Student only) */}
        {userRole === 'student' && (
          <button
            type="button"
            onClick={() => onNavigate('ai-assistant')}
            className="cc-theme-transition inline-flex h-10 items-center gap-2 rounded-xl bg-[var(--cc-primary)] px-3.5 sm:px-4 text-xs font-semibold text-white shadow-xs hover:bg-[var(--cc-primary-hover)] active:scale-[0.98]"
          >
            <Sparkles className="h-3.5 w-3.5 text-white" />
            <span className="hidden xs:inline sm:inline">Ask AI</span>
          </button>
        )}

        {/* Notification Bell */}
        <div ref={notifRef} className="relative">
          <button
            type="button"
            onClick={() => setNotifOpen((prev) => !prev)}
            aria-expanded={notifOpen}
            aria-label="Notifications"
            className="cc-theme-transition relative flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--cc-border)] bg-[var(--cc-card-bg)] text-[var(--cc-text)] hover:bg-[var(--cc-surface-subtle)]"
          >
            <Bell className="h-4 w-4" />
            {unreadCount > 0 && (
              <span className="absolute top-2.5 right-2.5 h-2 w-2 rounded-full bg-[#A62B21] ring-2 ring-[var(--cc-card-bg)]" />
            )}
          </button>

          {notifOpen && (
            <div className="cc-theme-transition absolute right-0 mt-2 w-80 sm:w-96 rounded-xl border border-[var(--cc-border)] bg-[var(--cc-card-bg)] p-3 shadow-lg">
              <div className="flex items-center justify-between border-b border-[var(--cc-border)] pb-2.5">
                <span className="text-xs font-semibold text-[var(--cc-text)]">
                  Notifications
                </span>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      setNotifications((prev) =>
                        prev.map((n) => ({ ...n, unread: false }))
                      )
                    }
                    className="text-[11px] font-medium text-[var(--cc-primary)] hover:underline"
                  >
                    Mark all read
                  </button>
                )}
              </div>

              <div className="mt-2 max-h-80 overflow-y-auto space-y-1">
                {notifications.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => handleNotificationClick(n)}
                    className={`flex w-full items-start gap-2.5 rounded-lg p-2.5 text-left transition-colors hover:bg-[var(--cc-surface-subtle)] ${
                      n.unread ? 'bg-[var(--cc-accent-bg)]/70' : ''
                    }`}
                  >
                    <span
                      className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                        n.unread ? 'bg-[#26785B]' : 'bg-transparent'
                      }`}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-xs font-semibold text-[var(--cc-text)]">
                          {n.title}
                        </p>
                        <span className="shrink-0 text-[10px] text-[var(--cc-text-muted)]">
                          {n.time}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-[var(--cc-text-muted)] line-clamp-2">
                        {maskPiiInText(n.detail, anonymousMode)}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Anonymous Mode Toggle Button (Student submission only) */}
        {userRole === 'student' && activeNav === 'submit-request' && (
          <button
            type="button"
            role="switch"
            aria-checked={anonymousMode}
            aria-label="Toggle Anonymous Mode"
            onClick={onToggleAnonymousMode}
            className={`cc-theme-transition inline-flex h-10 items-center gap-2 rounded-xl border px-3 text-xs font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cc-primary)]/40 ${
              anonymousMode
                ? 'border-[#073B32] bg-[#073B32] text-white shadow-xs hover:bg-[#0D4D4A]'
                : 'border-[#C8D6CD] bg-[#F3F8F4] text-[#073B32] hover:bg-[#E9F3EB]'
            }`}
          >
            {/* Shield with Eye-Off Icon */}
            <span className="relative flex h-4 w-4 shrink-0 items-center justify-center">
              <Shield className="h-4 w-4" strokeWidth={1.9} />
              <EyeOff
                className="absolute h-2 w-2"
                strokeWidth={2.4}
              />
            </span>

            <span className="hidden md:inline">Anonymous</span>

            {/* Modern Toggle Switch */}
            <span
              aria-hidden="true"
              className={`relative inline-flex h-4 w-7 shrink-0 items-center rounded-full transition-colors duration-250 ${
                anonymousMode ? 'bg-white/25' : 'bg-[#B9CBBF]'
              }`}
            >
              <span
                className={`inline-block h-3 w-3 rounded-full bg-white shadow-xs transition-transform duration-250 ${
                  anonymousMode ? 'translate-x-3.5' : 'translate-x-0.5'
                }`}
              />
            </span>
          </button>
        )}
      </div>

      {/* Expandable Mobile Search Bar */}
      {mobileSearchOpen && (
        <div className="cc-theme-transition absolute inset-x-0 top-[76px] z-30 border-b border-[var(--cc-border)] bg-[var(--cc-card-bg)] p-3 sm:hidden shadow-md">
          <div className="flex items-center gap-2 rounded-xl border border-[var(--cc-border)] bg-[var(--cc-surface-subtle)] px-3 py-2">
            <Search className="h-4 w-4 text-[var(--cc-text-muted)]" />
            <input
              type="text"
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search policies, cases..."
              className="flex-1 bg-transparent text-xs text-[var(--cc-text)] placeholder-[var(--cc-text-muted)] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setMobileSearchOpen(false)}
              className="text-xs font-medium text-[var(--cc-text-muted)]"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
