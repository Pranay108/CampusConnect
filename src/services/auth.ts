export type UserRole = 'student' | 'department';

export interface AuthAccount {
  id: string;
  role: UserRole;
  name: string;
  studentId: string;
  subtitle: string;
  email: string;
  initials: string;
  username: string;
  department?: string;
}

const SESSION_KEY = 'cc_auth_session_v1';

export const DEMO_ACCOUNTS: AuthAccount[] = [
  {
    id: 'student-aisha',
    role: 'student',
    name: 'Aisha Khan',
    studentId: 'CS23B1018',
    subtitle: 'Student · 2nd Year Engineering',
    email: 'aisha.k@university.edu',
    initials: 'AK',
    username: 'aisha',
  },
  {
    id: 'student-pranay',
    role: 'student',
    name: 'Pranay Burgalkar',
    studentId: 'CS22B1042',
    subtitle: 'Student · B.Tech CSE',
    email: 'pranay.b@university.edu',
    initials: 'PB',
    username: 'pranay',
  },
  {
    id: 'staff-financial',
    role: 'department',
    name: 'Meera Nair',
    studentId: 'STAFF-FA01',
    subtitle: 'Financial Aid Office',
    email: 'financial.aid@university.edu',
    initials: 'MN',
    username: 'financial',
    department: 'Financial Aid Office',
  },
  {
    id: 'staff-health',
    role: 'department',
    name: 'Dr. Priya Sharma',
    studentId: 'STAFF-HS01',
    subtitle: 'Health Services',
    email: 'health.services@university.edu',
    initials: 'PS',
    username: 'health',
    department: 'Health Services',
  },
  {
    id: 'staff-coordinator',
    role: 'department',
    name: 'Support Coordinator',
    studentId: 'STAFF-ALL',
    subtitle: 'All Departments (Coordinator)',
    email: 'support@university.edu',
    initials: 'SC',
    username: 'support',
    department: 'All Departments',
  },
];

/**
 * Prototype-only local authentication by role and username.
 * Requires a non-empty passphrase for form submissions without storing
 * hardcoded credentials in client-side source code.
 */
export function authenticateUser(
  username: string,
  passphrase: string,
  role: UserRole
): AuthAccount | null {
  const handle = username.trim().toLowerCase();
  if (!handle || !passphrase.trim()) return null;
  return (
    DEMO_ACCOUNTS.find(
      (acc) => acc.role === role && acc.username.toLowerCase() === handle
    ) || null
  );
}

export function getSavedSession(): AuthAccount | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { id?: string };
    return DEMO_ACCOUNTS.find((acc) => acc.id === parsed.id) || null;
  } catch {
    return null;
  }
}

export function saveSession(account: AuthAccount): void {
  try {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ id: account.id }));
  } catch {
    // Ignore storage errors
  }
}

export function clearSession(): void {
  try {
    sessionStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem('cc_anonymous_mode');
  } catch {
    // Ignore storage errors
  }
}
