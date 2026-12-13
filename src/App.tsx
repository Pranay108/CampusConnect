import { useEffect, useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { TopNavbar } from './components/TopNavbar';
import { PrivacyBanner } from './components/PrivacyBanner';
import { Toast, type ToastMessage } from './components/feedback/Toast';
import { INITIAL_REQUESTS, TRIAGE_QUEUE } from './data/mockData';
import type {
  ComplaintFilter,
  NavId,
  ReferralStatus,
  RequestStatus,
  SupportRequest,
} from './types/navigation';
import {
  deriveOverallStatus,
  getRequestReferrals,
} from './utils/referralRouting';
import { DashboardPage } from './pages/DashboardPage';
import { AIAssistantPage } from './pages/AIAssistantPage';
import { SubmitRequestPage } from './pages/SubmitRequestPage';
import { MyComplaintsPage } from './pages/MyComplaintsPage';
import { SmartTriagePage } from './pages/SmartTriagePage';
import { DepartmentPortalPage } from './pages/DepartmentPortalPage';
import { AnonymousReportingPage } from './pages/AnonymousReportingPage';
import { KnowledgeHubPage } from './pages/KnowledgeHubPage';
import { AnalyticsInsightsPage } from './pages/AnalyticsInsightsPage';
import { LoginPage } from './pages/LoginPage';
import {
  clearSession,
  getSavedSession,
  saveSession,
  type AuthAccount,
} from './services/auth';

const REQUESTS_STORAGE_KEY = 'cc_support_requests_v1';

function loadSavedRequests(): SupportRequest[] {
  try {
    const raw = localStorage.getItem(REQUESTS_STORAGE_KEY);
    if (!raw) return INITIAL_REQUESTS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : INITIAL_REQUESTS;
  } catch {
    return INITIAL_REQUESTS;
  }
}

export function App() {
  const [currentUser, setCurrentUser] = useState<AuthAccount | null>(() =>
    getSavedSession()
  );
  const [activeNav, setActiveNav] = useState<NavId>(() => {
    const saved = getSavedSession();
    return saved?.role === 'department' ? 'department-portal' : 'dashboard';
  });
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [requests, setRequests] = useState<SupportRequest[]>(loadSavedRequests);
  const [selectedComplaintId, setSelectedComplaintId] = useState<string>(
    () => loadSavedRequests()[0]?.id ?? INITIAL_REQUESTS[0].id
  );
  const [complaintFilter, setComplaintFilter] =
    useState<ComplaintFilter>('All');
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = (title: string, tone: 'success' | 'info' = 'success') => {
    const id = String(Date.now());
    setToast({ id, title, tone });
    setTimeout(() => {
      setToast((curr) => (curr?.id === id ? null : curr));
    }, 3000);
  };
  const [anonymousMode, setAnonymousMode] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem('cc_anonymous_mode') === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(REQUESTS_STORAGE_KEY, JSON.stringify(requests));
    } catch {
      // Ignore storage errors
    }
  }, [requests]);

  useEffect(() => {
    try {
      sessionStorage.setItem('cc_anonymous_mode', String(anonymousMode));
    } catch {
      // Ignore storage errors
    }
    document.documentElement.setAttribute(
      'data-anonymous',
      anonymousMode ? 'true' : 'false'
    );
  }, [anonymousMode]);

  const handleLogin = (account: AuthAccount) => {
    saveSession(account);
    setCurrentUser(account);
    setAnonymousMode(false);
    setActiveNav(
      account.role === 'department' ? 'department-portal' : 'dashboard'
    );
    showToast(`Signed in as ${account.name}`, 'info');
  };

  const handleLogout = () => {
    clearSession();
    setCurrentUser(null);
    setAnonymousMode(false);
    setMobileMenuOpen(false);
    document.documentElement.setAttribute('data-anonymous', 'false');
  };

  const pendingCount = requests.filter((r) => r.status !== 'Resolved').length;
  const triageCount = TRIAGE_QUEUE.filter((t) => !t.autoRouted).length;

  const handleSubmitRequest = (newReq: SupportRequest) => {
    setRequests((prev) => [newReq, ...prev]);
    setSelectedComplaintId(newReq.id);
    setComplaintFilter('All');
  };

  const handleAddReply = (requestId: string, text: string) => {
    setRequests((prev) =>
      prev.map((req) =>
        req.id === requestId
          ? {
              ...req,
              updatedAt: 'Just now',
              messages: [
                ...req.messages,
                {
                  sender: currentUser?.name ?? 'Student',
                  role: 'Student',
                  time: 'Just now',
                  text,
                },
              ],
            }
          : req
      )
    );
  };

  const handleUpdateStatus = (
    requestId: string,
    status: RequestStatus,
    note?: string
  ) => {
    setRequests((prev) =>
      prev.map((req) => {
        if (req.id !== requestId) return req;
        const nextMessages = note
          ? [
              ...req.messages,
              {
                sender: req.department,
                role: 'Department' as const,
                time: 'Just now',
                text: note,
              },
            ]
          : req.messages;
        return {
          ...req,
          status,
          updatedAt: 'Just now',
          slaRemaining: status === 'Resolved' ? 'Met' : req.slaRemaining,
          messages: nextMessages,
        };
      })
    );
  };

  const handleUpdateReferral = (
    requestId: string,
    department: string,
    status: ReferralStatus,
    studentUpdate?: string,
    assignedStaff?: string
  ) => {
    setRequests((prev) =>
      prev.map((req) => {
        if (req.id !== requestId) return req;
        const baseReferrals = getRequestReferrals(req);
        const trimmedUpdate = studentUpdate?.trim();
        const nextReferrals = baseReferrals.map((ref) => {
          if (ref.department !== department) return ref;
          const nextUpdates = trimmedUpdate
            ? [
                ...ref.studentUpdates,
                {
                  id: `UPD-${Date.now()}`,
                  sender: assignedStaff || ref.assignedStaff || department,
                  time: 'Just now',
                  text: trimmedUpdate,
                },
              ]
            : ref.studentUpdates;
          return {
            ...ref,
            status,
            assignedStaff: assignedStaff ?? ref.assignedStaff,
            updatedAt: 'Just now',
            studentUpdates: nextUpdates,
          };
        });

        const overallStatus = deriveOverallStatus(nextReferrals);
        const nextMessages = trimmedUpdate
          ? [
              ...req.messages,
              {
                sender: `${department}${assignedStaff ? ` (${assignedStaff})` : ''}`,
                role: 'Department' as const,
                time: 'Just now',
                text: trimmedUpdate,
              },
            ]
          : req.messages;

        const nextTimeline = [
          ...req.timeline,
          {
            step: `${department}: ${status}`,
            time: 'Just now',
            detail: trimmedUpdate || `Referral status updated to ${status}`,
            completed: true,
          },
        ];

        return {
          ...req,
          status: overallStatus,
          updatedAt: 'Just now',
          slaRemaining: overallStatus === 'Resolved' ? 'Met' : req.slaRemaining,
          referrals: nextReferrals,
          messages: nextMessages,
          timeline: nextTimeline,
        };
      })
    );
  };

  const handleAddInternalNote = (
    requestId: string,
    department: string,
    noteText: string,
    author = 'Department Staff'
  ) => {
    const trimmed = noteText.trim();
    if (!trimmed) return;
    setRequests((prev) =>
      prev.map((req) => {
        if (req.id !== requestId) return req;
        const baseReferrals = getRequestReferrals(req);
        const nextReferrals = baseReferrals.map((ref) =>
          ref.department === department
            ? {
                ...ref,
                internalNotes: [
                  ...ref.internalNotes,
                  {
                    id: `NOTE-${Date.now()}`,
                    sender: author,
                    time: 'Just now',
                    text: trimmed,
                  },
                ],
              }
            : ref
        );
        return {
          ...req,
          referrals: nextReferrals,
        };
      })
    );
  };

  if (!currentUser) {
    return (
      <>
        <LoginPage onLogin={handleLogin} />
        <Toast toast={toast} onDismiss={() => setToast(null)} />
      </>
    );
  }

  const renderPage = () => {
    const isDeptUser = currentUser.role === 'department';
    const effectiveNav: NavId =
      isDeptUser &&
      ['dashboard', 'submit-request', 'my-complaints', 'ai-assistant', 'anonymous-reporting'].includes(
        activeNav
      )
        ? 'department-portal'
        : !isDeptUser && activeNav === 'department-portal'
          ? 'dashboard'
          : activeNav;

    switch (effectiveNav) {
      case 'dashboard':
        return (
          <DashboardPage
            requests={requests}
            anonymousMode={anonymousMode}
            onNavigate={setActiveNav}
            onSelectRequest={setSelectedComplaintId}
            onFilterComplaints={setComplaintFilter}
          />
        );
      case 'ai-assistant':
        return (
          <AIAssistantPage
            anonymousMode={anonymousMode}
            onNavigate={setActiveNav}
          />
        );
      case 'submit-request':
        return (
          <SubmitRequestPage
            existingRequests={requests}
            studentName={currentUser.name}
            studentId={currentUser.studentId}
            anonymousMode={anonymousMode}
            onToggleAnonymousMode={setAnonymousMode}
            onSubmitRequest={handleSubmitRequest}
            onNavigate={setActiveNav}
            onNotify={(msg) => showToast(msg)}
          />
        );
      case 'my-complaints':
        return (
          <MyComplaintsPage
            requests={requests}
            selectedId={selectedComplaintId}
            activeFilter={complaintFilter}
            anonymousMode={anonymousMode}
            onChangeFilter={setComplaintFilter}
            onSelectId={setSelectedComplaintId}
            onAddReply={handleAddReply}
          />
        );
      case 'smart-triage':
        return <SmartTriagePage anonymousMode={anonymousMode} />;
      case 'department-portal':
        return (
          <DepartmentPortalPage
            key={currentUser.id}
            requests={requests}
            defaultDepartment={currentUser.department}
            staffName={currentUser.name}
            onUpdateStatus={handleUpdateStatus}
            onUpdateReferral={handleUpdateReferral}
            onAddInternalNote={handleAddInternalNote}
            onNotify={(msg) => showToast(msg)}
          />
        );
      case 'anonymous-reporting':
        return <AnonymousReportingPage />;
      case 'knowledge-hub':
        return <KnowledgeHubPage />;
      case 'analytics':
        return <AnalyticsInsightsPage onNotify={(msg) => showToast(msg)} />;
    }
  };

  const studentSubmissionAnon =
    currentUser.role === 'student' &&
    activeNav === 'submit-request' &&
    anonymousMode;

  return (
    <div
      data-anonymous={studentSubmissionAnon ? 'true' : 'false'}
      className="cc-theme-transition min-h-screen bg-[var(--cc-bg)] text-[var(--cc-text)]"
    >
      <Sidebar
        activeNav={activeNav}
        onSelectNav={setActiveNav}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        pendingCount={pendingCount}
        triageCount={triageCount}
        anonymousMode={studentSubmissionAnon}
        currentUser={currentUser}
        onLogout={handleLogout}
      />

      {/* Main Content Shell */}
      <div
        className={`flex min-h-screen flex-col transition-all duration-200 ease-out ${
          sidebarCollapsed ? 'lg:pl-[76px]' : 'lg:pl-[280px]'
        }`}
      >
        <TopNavbar
          activeNav={activeNav}
          userRole={currentUser.role}
          requests={requests}
          anonymousMode={anonymousMode}
          onToggleAnonymousMode={() => setAnonymousMode((prev) => !prev)}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onNavigate={setActiveNav}
          onSelectRequest={setSelectedComplaintId}
        />

        {studentSubmissionAnon && (
          <PrivacyBanner onTurnOff={() => setAnonymousMode(false)} />
        )}

        <main className="flex-1 px-4 py-6 sm:px-8 sm:py-6">
          {renderPage()}
        </main>
      </div>

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}

export default App;
