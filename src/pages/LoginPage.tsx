import React, { useState } from 'react';
import {
  Building2,
  GraduationCap,
  Lock,
  LogIn,
  ShieldCheck,
  UserRound,
} from 'lucide-react';
import {
  authenticateUser,
  DEMO_ACCOUNTS,
  type AuthAccount,
  type UserRole,
} from '../services/auth';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { Input } from '../components/common/FormControls';

interface LoginPageProps {
  onLogin: (account: AuthAccount) => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onLogin }) => {
  const [role, setRole] = useState<UserRole>('student');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const roleAccounts = DEMO_ACCOUNTS.filter((acc) => acc.role === role);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const match = authenticateUser(username, password, role);
    if (!match) {
      setError(
        `Invalid ${role === 'student' ? 'student' : 'department staff'} credentials. Use one of the quick demo accounts below or check your username/password.`
      );
      return;
    }
    setError('');
    onLogin(match);
  };

  return (
    <div className="cc-theme-transition min-h-screen bg-[var(--cc-bg)] text-[var(--cc-text)] flex flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--cc-primary)] text-white shadow-sm">
            <GraduationCap className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--cc-text)]">
            CampusConnect
          </h1>
          <p className="cc-secondary-text">
            Sign in to submit requests, track referrals, or manage department queues.
          </p>
        </div>

        <Card className="p-6 space-y-5">
          {/* Role Switcher */}
          <div className="grid grid-cols-2 gap-2 rounded-[var(--cc-radius-md)] bg-[var(--cc-surface-subtle)] p-1">
            {[
              { id: 'student' as const, label: 'Student Login', icon: UserRound },
              {
                id: 'department' as const,
                label: 'Department Staff',
                icon: Building2,
              },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = role === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setRole(tab.id);
                    setError('');
                  }}
                  className={`flex items-center justify-center gap-2 rounded-[var(--cc-radius-sm)] py-2 text-xs font-semibold transition-all ${active
                      ? 'bg-[var(--cc-card-bg)] text-[var(--cc-primary)] shadow-[var(--cc-shadow-xs)]'
                      : 'text-[var(--cc-text-muted)] hover:text-[var(--cc-text)]'
                    }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              id="login-username"
              label="Username"
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                setError('');
              }}
              placeholder={
                role === 'student'
                  ? 'e.g., aisha or pranay'
                  : 'e.g., financial, health, or support'
              }
            />

            <Input
              id="login-password"
              label="Passphrase (Prototype)"
              type="password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setError('');
              }}
              placeholder="Enter any passphrase for demo login"
            />

            {error && (
              <p
                role="alert"
                className="rounded-[var(--cc-radius-sm)] border border-[#E5B4B4] bg-[#FDF2F2] px-3 py-2 text-xs text-[#9B2C2C]"
              >
                {error}
              </p>
            )}

            <Button
              type="submit"
              variant="primary"
              size="lg"
              className="w-full"
              leftIcon={<LogIn className="h-4 w-4" />}
            >
              Sign In as {role === 'student' ? 'Student' : 'Department Staff'}
            </Button>
          </form>

          {/* Quick Demo Accounts */}
          <div className="border-t border-[var(--cc-border)] pt-4 space-y-2.5">
            <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--cc-text-muted)]">
              <ShieldCheck className="h-3.5 w-3.5 text-[var(--cc-primary)]" />
              Quick Demo Sign-In
            </p>
            <div className="grid grid-cols-1 gap-2">
              {roleAccounts.map((acc) => (
                <button
                  key={acc.id}
                  type="button"
                  onClick={() => onLogin(acc)}
                  className="flex items-center justify-between rounded-[var(--cc-radius-md)] border border-[var(--cc-border)] bg-[var(--cc-surface-subtle)]/60 px-3 py-2 text-left text-xs transition-colors hover:border-[var(--cc-primary)]/40 hover:bg-[var(--cc-accent-bg)]/50"
                >
                  <div>
                    <p className="font-semibold text-[var(--cc-text)]">
                      {acc.name}
                    </p>
                    <p className="text-[11px] text-[var(--cc-text-muted)]">
                      {acc.subtitle} · @{acc.username}
                    </p>
                  </div>
                  <span className="rounded-full bg-[var(--cc-accent-bg)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--cc-primary)]">
                    Sign in
                  </span>
                </button>
              ))}
            </div>
          </div>
        </Card>

        <p className="flex items-center justify-center gap-1.5 text-[11px] text-[var(--cc-text-muted)]">
          <Lock className="h-3 w-3" />
          Prototype session — submitted requests persist across logins.
        </p>
      </div>
    </div>
  );
};
