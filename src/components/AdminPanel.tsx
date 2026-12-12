import React, { useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  Bell,
  ChevronLeft,
  ChevronRight,
  Download,
  FileSpreadsheet,
  Lock,
  LogOut,
  MessageCircle,
  Play,
  RefreshCw,
  Save,
  Search,
  Settings,
  UserPlus,
  Users,
  Wrench,
} from 'lucide-react';
import { auth, authFetch, logOut, signInWithGoogle } from '../lib/firebase.ts';
import {
  STATUS_FLOW,
  type AutomationRulesConfig,
  type ComputedReminder,
} from '../shared/rtoLogic.ts';
import type { Translations } from '../shared/i18n.ts';
import type { AdminDashboardResponse } from '../types/app.ts';
import { exportApplicationsToExcel } from '../utils/exportTools.ts';
import { AdminApplicationModal } from './AdminApplicationModal.tsx';
import { AdminWalkInModal } from './AdminWalkInModal.tsx';
import { AdminServicesEditor } from './AdminServicesEditor.tsx';

interface AdminPanelProps {
  t: Translations;
  onServicesChanged: () => void;
}

type AdminTab = 'due' | 'applications' | 'services' | 'settings';

export const AdminPanel: React.FC<AdminPanelProps> = ({ t, onServicesChanged }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);

  const [tab, setTab] = useState<AdminTab>('due');
  const [dashboard, setDashboard] = useState<AdminDashboardResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Search, filter & pagination
  const [searchQ, setSearchQ] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [exporting, setExporting] = useState(false);

  // Modals
  const [selectedAppId, setSelectedAppId] = useState<number | null>(null);
  const [showWalkIn, setShowWalkIn] = useState(false);

  // Editable rules state
  const [rulesDraft, setRulesDraft] = useState<AutomationRulesConfig | null>(null);
  const [savingRules, setSavingRules] = useState(false);
  const [sendingReminderKey, setSendingReminderKey] = useState<string | null>(null);
  const [runningCron, setRunningCron] = useState(false);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  const loadDashboard = async (
    qOverride?: string,
    statusOverride?: string,
    pageOverride?: number,
  ) => {
    setLoading(true);
    setError('');
    try {
      const q = qOverride !== undefined ? qOverride : searchQ;
      const st = statusOverride !== undefined ? statusOverride : statusFilter;
      const targetPage = pageOverride !== undefined ? pageOverride : page;
      const params = new URLSearchParams();
      if (q.trim()) params.set('q', q.trim());
      if (st && st !== 'all') params.set('status', st);
      params.set('page', String(targetPage));
      params.set('pageSize', '50');
      const resp = await authFetch(`/api/admin/dashboard?${params.toString()}`);
      const data: AdminDashboardResponse & { error?: string } = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Could not access admin dashboard.');
      }
      setDashboard(data);
      setRulesDraft(data.settings);
      setPage(data.pagination?.page ?? targetPage);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load admin dashboard.');
    } finally {
      setLoading(false);
    }
  };

  const handleExportExcel = async (fullBackup = false) => {
    setExporting(true);
    setError('');
    setNotice('');
    try {
      const params = new URLSearchParams();
      if (!fullBackup) {
        if (searchQ.trim()) params.set('q', searchQ.trim());
        if (statusFilter && statusFilter !== 'all') params.set('status', statusFilter);
      }
      const query = params.toString();
      const resp = await authFetch(`/api/admin/export${query ? `?${query}` : ''}`);
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Could not export applications.');
      }
      exportApplicationsToExcel(data.applications || []);
      setNotice(
        `Exported ${data.exportedCount ?? (data.applications?.length || 0)} customer records to Excel.`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Export failed. Please try again.');
    } finally {
      setExporting(false);
    }
  };

  useEffect(() => {
    if (authReady && user) {
      loadDashboard();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, user]);

  const handleGoogleSignIn = async () => {
    setSigningIn(true);
    setError('');
    try {
      await signInWithGoogle();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Sign-in cancelled or blocked. Please allow popup and try again.',
      );
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await logOut();
    setDashboard(null);
    setError('');
  };

  const handleOneTapSend = async (rem: ComputedReminder) => {
    const key = `${rem.applicationId}:${rem.ruleType}:${rem.dueDate}`;
    setSendingReminderKey(key);
    setNotice('');
    setError('');
    try {
      const resp = await authFetch('/api/admin/reminders/send', {
        method: 'POST',
        body: JSON.stringify({
          applicationId: rem.applicationId,
          ruleType: rem.ruleType,
          dueDate: rem.dueDate,
          mobile: rem.mobile,
          language: rem.language,
          messageText: rem.messageText,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Could not log message.');
      setNotice(
        data.dispatch?.mode === 'api'
          ? `Sent automatically via API to ${rem.customerName}.`
          : `Marked sent for ${rem.customerName}. Open WhatsApp link if sending manually.`,
      );
      await loadDashboard();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send reminder.');
    } finally {
      setSendingReminderKey(null);
    }
  };

  const handleRunDailyJob = async () => {
    setRunningCron(true);
    setNotice('');
    try {
      const resp = await authFetch('/api/admin/reminders/run-daily', { method: 'POST' });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Daily job failed.');
      setNotice(
        `Daily 9 AM check done (${data.checkedAt}): ${data.dueCount} due, ${data.autoDeliveredCount} auto-dispatched via API.`,
      );
      await loadDashboard();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Daily job check failed.');
    } finally {
      setRunningCron(false);
    }
  };

  const handleSaveRules = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rulesDraft) return;
    setSavingRules(true);
    setError('');
    setNotice('');
    try {
      const resp = await authFetch('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify(rulesDraft),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Could not save rules.');
      setNotice('Reminder rules and shop settings saved.');
      await loadDashboard();
      onServicesChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save rules.');
    } finally {
      setSavingRules(false);
    }
  };

  if (!authReady) {
    return (
      <section className="max-w-md mx-auto px-4 py-16 text-center text-[#C7CBD1] font-medium">
        Checking admin session...
      </section>
    );
  }

  if (!user) {
    return (
      <section className="max-w-md mx-auto px-4 py-14 pb-24">
        <div className="mac-card rounded-3xl p-6 sm:p-8 space-y-6 text-center">
          <div className="w-14 h-14 rounded-2xl bg-[#C6A878]/12 border border-[#C6A878]/30 flex items-center justify-center text-[#C6A878] mx-auto">
            <Lock className="w-7 h-7" />
          </div>
          <div className="space-y-2">
            <p className="text-xs font-semibold tracking-wider text-[#C6A878]">
              MH-13 SOLAPUR · SECURE PORTAL
            </p>
            <h1 className="text-2xl font-bold text-[#F8FAFC]">Admin Panel Login</h1>
            <p className="text-sm text-[#C7CBD1] leading-relaxed">
              Authorized access for <strong className="text-[#F8FAFC]">Ganesh Kamble</strong> (Viraj
              Online Services, Solapur). Customer documents and fee records are strictly protected.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-2xl bg-red-950/60 border border-red-500/35 p-3 text-sm font-semibold text-red-200 text-left"
            >
              {error}
            </div>
          )}

          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={signingIn}
            className="mac-btn w-full min-h-[52px] px-5 rounded-2xl bg-[#648CFF] hover:bg-[#7A9DFF] text-[#0B0D10] font-bold text-base disabled:opacity-60 transition-colors cursor-pointer"
          >
            {signingIn ? 'Signing in...' : 'Sign in with Google'}
          </button>

          <p className="text-xs text-[#8B93A1]">
            Protected by Firebase Authentication &amp; Cloud SQL server-side verification.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-8 pb-20 space-y-6">
      {/* Admin Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#C7CBD1]/12 pb-5">
        <div>
          <p className="text-xs font-semibold tracking-wider text-[#C6A878]">
            MH-13 SOLAPUR · MANAGEMENT CONSOLE
          </p>
          <h1 className="text-2xl font-bold text-[#F8FAFC] mt-0.5">Viraj Admin Dashboard</h1>
          <p className="text-xs sm:text-sm text-[#8B93A1] mt-0.5">
            Signed in as <strong className="text-[#C7CBD1]">{user.email}</strong>{' '}
            <span aria-hidden="true">·</span> {dashboard?.todayIso || ''}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowWalkIn(true)}
            className="mac-btn inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl bg-[#648CFF] hover:bg-[#7A9DFF] text-[#0B0D10] text-sm font-bold cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>Add Walk-in</span>
          </button>
          <button
            type="button"
            onClick={() => loadDashboard()}
            aria-label="Refresh dashboard"
            className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-xl border border-[#C7CBD1]/16 bg-[#242830] text-[#F8FAFC] hover:bg-[#2F3540] cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-xl border border-[#C7CBD1]/16 bg-[#242830] text-sm font-semibold text-[#C7CBD1] hover:text-[#F8FAFC] hover:bg-[#2F3540] cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-2xl bg-red-950/60 border border-red-500/35 p-4 text-sm font-semibold text-red-200"
        >
          {error}
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="rounded-2xl bg-[#111827] border border-[#C6A878]/40 p-4 text-sm font-semibold text-[#C6A878]"
        >
          {notice}
        </div>
      )}

      {/* KPI Strip */}
      {dashboard && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="mac-card rounded-2xl p-4 sm:p-5">
            <p className="text-xs font-medium text-[#8B93A1]">Messages Due Today</p>
            <p className="text-3xl font-bold font-mono-data text-[#C6A878] mt-1">
              {dashboard.summary.dueRemindersCount}
            </p>
          </div>
          <div className="mac-card rounded-2xl p-4 sm:p-5">
            <p className="text-xs font-medium text-[#8B93A1]">Total Customers</p>
            <p className="text-3xl font-bold font-mono-data text-[#F8FAFC] mt-1">
              {dashboard.summary.totalApplications}
            </p>
            <p className="text-xs text-[#8B93A1] mt-1">
              New today:{' '}
              <strong className="tabular-nums text-[#C7CBD1]">{dashboard.summary.newToday}</strong>
            </p>
          </div>
          <div className="mac-card rounded-2xl p-4 sm:p-5">
            <p className="text-xs font-medium text-[#8B93A1]">Fees Collected</p>
            <p className="text-3xl font-bold font-mono-data text-[#A9C7E8] mt-1">
              ₹{dashboard.summary.totalCollected.toLocaleString('en-IN')}
            </p>
          </div>
          <div className="mac-card rounded-2xl p-4 sm:p-5">
            <p className="text-xs font-medium text-[#8B93A1]">Pending Balance</p>
            <p className="text-3xl font-bold font-mono-data text-[#648CFF] mt-1">
              ₹{dashboard.summary.pendingFees.toLocaleString('en-IN')}
            </p>
          </div>
        </div>
      )}

      {/* Admin Navigation Tabs */}
      <div
        className="flex flex-wrap items-center gap-1.5 p-1.5 bg-[#111827] border border-[#C7CBD1]/12 rounded-2xl w-fit"
        role="tablist"
      >
        {(
          [
            {
              id: 'due',
              label: `Messages Due Today (${dashboard?.summary.dueRemindersCount ?? 0})`,
              Icon: Bell,
            },
            { id: 'applications', label: 'Customers & Status', Icon: Users },
            { id: 'services', label: 'Services & Docs', Icon: Wrench },
            { id: 'settings', label: 'Rules & Setup', Icon: Settings },
          ] as const
        ).map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`inline-flex items-center gap-2 min-h-[42px] px-4 rounded-xl text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tab === id
                ? 'bg-[#242830] text-[#F8FAFC] border border-[#C6A878]/50'
                : 'text-[#8B93A1] hover:text-[#F8FAFC]'
            }`}
          >
            <Icon className="w-4 h-4" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* TAB 1: MESSAGES DUE TODAY */}
      {tab === 'due' && dashboard && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-[#F8FAFC]">
                Messages Due Today ({dashboard.dueReminders.length})
              </h2>
              <p className="text-sm text-[#C7CBD1]">
                Automatic 30-day LL, 1-day test, pass collection, 2-year heavy licence &amp; renewal
                alerts in each customer&apos;s language.
              </p>
            </div>
            <button
              type="button"
              onClick={handleRunDailyJob}
              disabled={runningCron}
              className="mac-btn inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl bg-[#648CFF] hover:bg-[#7A9DFF] text-[#0B0D10] text-sm font-bold disabled:opacity-60 cursor-pointer"
            >
              <Play className="w-4 h-4" />
              <span>{runningCron ? 'Running...' : 'Run 9 AM Daily Check Now'}</span>
            </button>
          </div>

          {dashboard.dueReminders.length === 0 ? (
            <div className="mac-card rounded-3xl p-8 text-center text-[#C7CBD1] font-medium">
              All reminders due today have been sent!
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {dashboard.dueReminders.map((rem) => {
                const key = `${rem.applicationId}:${rem.ruleType}:${rem.dueDate}`;
                return (
                  <article
                    key={key}
                    className="mac-card rounded-3xl p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-xs font-semibold text-[#C6A878]">
                            {t.ruleLabels[rem.ruleType]} · {rem.language.toUpperCase()}
                          </p>
                          <h3 className="text-base font-bold text-[#F8FAFC] mt-0.5">
                            {rem.customerName}
                          </h3>
                          <p className="text-xs font-mono-data text-[#8B93A1]">
                            {rem.trackingId} · {rem.mobile} · Due {rem.dueDate}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSelectedAppId(rem.applicationId)}
                          className="text-xs font-semibold text-[#A9C7E8] hover:text-[#F8FAFC] underline shrink-0 cursor-pointer"
                        >
                          Open File
                        </button>
                      </div>

                      <pre className="whitespace-pre-wrap font-sans text-xs sm:text-sm text-[#C7CBD1] bg-[#0B0D10] border border-[#C7CBD1]/12 rounded-2xl p-3.5 leading-relaxed">
                        {rem.messageText}
                      </pre>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#C7CBD1]/10">
                      <a
                        href={rem.whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => handleOneTapSend(rem)}
                        className="mac-btn flex-1 min-h-[44px] px-4 rounded-xl bg-[#648CFF] hover:bg-[#7A9DFF] text-[#0B0D10] text-sm font-bold flex items-center justify-center gap-2 transition-colors"
                      >
                        <MessageCircle className="w-4 h-4" />
                        <span>
                          {sendingReminderKey === key ? 'Logging...' : 'One-Tap Send WhatsApp'}
                        </span>
                      </a>

                      <a
                        href={`sms:+91${rem.mobile}?body=${encodeURIComponent(rem.messageText)}`}
                        onClick={() => handleOneTapSend(rem)}
                        className="mac-btn min-h-[44px] px-4 rounded-xl bg-[#C6A878] hover:bg-[#D5B98A] text-[#0B0D10] text-sm font-bold flex items-center justify-center transition-colors"
                      >
                        SMS
                      </a>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: APPLICATIONS LIST & SEARCH */}
      {tab === 'applications' && dashboard && (
        <div className="space-y-4">
          {/* Search + Export */}
          <div className="mac-card rounded-3xl p-4 flex flex-col md:flex-row gap-3">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setPage(1);
                loadDashboard(searchQ, statusFilter, 1);
              }}
              className="flex-1 flex gap-2"
            >
              <label htmlFor="admin-search" className="sr-only">
                Search by name, mobile, or tracking ID
              </label>
              <input
                id="admin-search"
                type="text"
                value={searchQ}
                onChange={(e) => setSearchQ(e.target.value)}
                placeholder="Search by customer name, mobile, or tracking ID..."
                className="flex-1 min-h-[44px] px-3.5 rounded-xl border border-[#C7CBD1]/16 bg-[#0B0D10] text-sm text-[#F8FAFC] placeholder:text-[#8B93A1] focus:outline-none focus:border-[#648CFF]"
              />
              <button
                type="submit"
                className="mac-btn min-h-[44px] px-4 rounded-xl bg-[#648CFF] hover:bg-[#7A9DFF] text-[#0B0D10] text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Search className="w-4 h-4" />
                <span>Search</span>
              </button>
            </form>

            <button
              type="button"
              disabled={exporting}
              onClick={() => handleExportExcel(false)}
              className="mac-btn min-h-[44px] px-4 rounded-xl bg-[#242830] hover:bg-[#2F3540] border border-[#C6A878]/35 text-[#C6A878] text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 disabled:opacity-60 cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>{exporting ? 'Exporting...' : 'Export Excel (.xls)'}</span>
            </button>
          </div>

          {/* Status Filter Segmented Controls */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setStatusFilter('all');
                setPage(1);
                loadDashboard(searchQ, 'all', 1);
              }}
              className={`min-h-[38px] px-3 rounded-xl text-xs font-semibold cursor-pointer ${
                statusFilter === 'all'
                  ? 'bg-[#648CFF] text-[#0B0D10]'
                  : 'bg-[#111827] border border-[#C7CBD1]/14 text-[#C7CBD1] hover:text-[#F8FAFC]'
              }`}
            >
              All ({dashboard.summary.totalApplications})
            </button>
            {STATUS_FLOW.map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => {
                  setStatusFilter(st);
                  setPage(1);
                  loadDashboard(searchQ, st, 1);
                }}
                className={`min-h-[38px] px-3 rounded-xl text-xs font-semibold cursor-pointer ${
                  statusFilter === st
                    ? 'bg-[#648CFF] text-[#0B0D10]'
                    : 'bg-[#111827] border border-[#C7CBD1]/14 text-[#C7CBD1] hover:text-[#F8FAFC]'
                }`}
              >
                {t.statuses[st]} ({dashboard.summary.statusCounts[st] || 0})
              </button>
            ))}
          </div>

          {/* Responsive Table */}
          <div className="mac-card rounded-3xl overflow-hidden">
            {dashboard.applications.length === 0 ? (
              <p className="p-8 text-center text-sm text-[#8B93A1]">
                No matching applications found.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-[#C7CBD1]/12 bg-[#0B0D10]/70 text-xs font-semibold text-[#8B93A1]">
                      <th className="py-3.5 px-4">Tracking ID</th>
                      <th className="py-3.5 px-4">Customer</th>
                      <th className="py-3.5 px-4">Service &amp; Vehicle</th>
                      <th className="py-3.5 px-4">Status</th>
                      <th className="py-3.5 px-4">Fees</th>
                      <th className="py-3.5 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#C7CBD1]/10">
                    {dashboard.applications.map((a) => {
                      const bal = Math.max(0, a.totalFee - a.paidAmount);
                      return (
                        <tr key={a.id} className="hover:bg-[#111827]/70">
                          <td className="py-3.5 px-4 font-mono-data font-bold text-[#C6A878] whitespace-nowrap">
                            {a.trackingId}
                            <div className="text-[11px] font-sans font-normal text-[#8B93A1]">
                              {a.source === 'walkin' ? 'Walk-in' : 'Online'} · {a.aadhaarMasked}
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <p className="font-semibold text-[#F8FAFC]">{a.customerName}</p>
                            <p className="text-xs font-mono-data text-[#8B93A1]">{a.mobile}</p>
                          </td>
                          <td className="py-3.5 px-4">
                            <p className="font-medium text-[#F8FAFC]">{a.serviceNameEn}</p>
                            <p className="text-xs text-[#8B93A1]">{a.vehicleType}</p>
                          </td>
                          <td className="py-3.5 px-4 font-semibold text-[#A9C7E8] whitespace-nowrap">
                            {t.statuses[a.status]}
                          </td>
                          <td className="py-3.5 px-4 font-mono-data whitespace-nowrap">
                            <span className="font-bold text-[#F8FAFC]">₹{a.paidAmount}</span>
                            <span className="text-[#8B93A1]"> / ₹{a.totalFee}</span>
                            {bal > 0 && (
                              <div className="text-[11px] text-[#C6A878] font-semibold">
                                Due ₹{bal}
                              </div>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => setSelectedAppId(a.id)}
                              className="min-h-[38px] px-3.5 rounded-xl bg-[#242830] hover:bg-[#648CFF] text-[#F8FAFC] hover:text-[#0B0D10] text-xs font-semibold cursor-pointer"
                            >
                              Manage
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {dashboard.pagination && dashboard.pagination.totalCount > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 border-t border-[#C7CBD1]/12 bg-[#0B0D10]/55">
                <p className="text-xs font-mono-data text-[#8B93A1]">
                  Page{' '}
                  <strong className="text-[#F8FAFC]">{dashboard.pagination.page}</strong> of{' '}
                  <strong className="text-[#F8FAFC]">{dashboard.pagination.totalPages}</strong> ·{' '}
                  {dashboard.pagination.totalCount.toLocaleString('en-IN')} records
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={!dashboard.pagination.hasPrev || loading}
                    onClick={() =>
                      loadDashboard(searchQ, statusFilter, Math.max(1, page - 1))
                    }
                    className="inline-flex items-center gap-1 min-h-[38px] px-3 rounded-xl border border-[#C7CBD1]/16 bg-[#242830] text-xs font-semibold text-[#F8FAFC] hover:bg-[#2F3540] disabled:opacity-45 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>Previous</span>
                  </button>
                  <button
                    type="button"
                    disabled={!dashboard.pagination.hasNext || loading}
                    onClick={() => loadDashboard(searchQ, statusFilter, page + 1)}
                    className="inline-flex items-center gap-1 min-h-[38px] px-3 rounded-xl border border-[#C7CBD1]/16 bg-[#242830] text-xs font-semibold text-[#F8FAFC] hover:bg-[#2F3540] disabled:opacity-45 cursor-pointer"
                  >
                    <span>Next</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: SERVICES & DOCUMENT CHECKLIST EDITOR */}
      {tab === 'services' && dashboard && (
        <AdminServicesEditor
          services={dashboard.services}
          onRefresh={() => {
            loadDashboard();
            onServicesChanged();
          }}
        />
      )}

      {/* TAB 4: EDITABLE AUTOMATION RULES & SETUP */}
      {tab === 'settings' && rulesDraft && dashboard && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleSaveRules}
            className="lg:col-span-7 mac-card rounded-3xl p-6 space-y-5"
          >
            <div>
              <h2 className="text-lg font-bold text-[#F8FAFC]">
                Automatic Reminder Rules &amp; Shop Details
              </h2>
              <p className="text-sm text-[#C7CBD1]">
                Change the 30-day Learning Licence rule, 2-year Heavy Licence rule, or renewal
                timing anytime.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="rule-ll" className="block text-xs font-semibold text-[#C7CBD1] mb-1">
                  Learning Licence Waiting Days
                </label>
                <input
                  id="rule-ll"
                  type="number"
                  min={1}
                  max={180}
                  value={rulesDraft.llWaitingDays}
                  onChange={(e) =>
                    setRulesDraft({ ...rulesDraft, llWaitingDays: Number(e.target.value) })
                  }
                  className="w-full min-h-[44px] px-3 rounded-xl border border-[#C7CBD1]/16 bg-[#0B0D10] text-[#F8FAFC] font-mono-data font-bold"
                />
              </div>
              <div>
                <label htmlFor="rule-hv" className="block text-xs font-semibold text-[#C7CBD1] mb-1">
                  Heavy Vehicle Eligibility (Years after LMV)
                </label>
                <input
                  id="rule-hv"
                  type="number"
                  min={1}
                  max={10}
                  value={rulesDraft.heavyVehicleYears}
                  onChange={(e) =>
                    setRulesDraft({ ...rulesDraft, heavyVehicleYears: Number(e.target.value) })
                  }
                  className="w-full min-h-[44px] px-3 rounded-xl border border-[#C7CBD1]/16 bg-[#0B0D10] text-[#F8FAFC] font-mono-data font-bold"
                />
              </div>
              <div>
                <label htmlFor="rule-ren" className="block text-xs font-semibold text-[#C7CBD1] mb-1">
                  Renewal Reminder (Days before expiry)
                </label>
                <input
                  id="rule-ren"
                  type="number"
                  min={1}
                  max={90}
                  value={rulesDraft.renewalReminderDays}
                  onChange={(e) =>
                    setRulesDraft({ ...rulesDraft, renewalReminderDays: Number(e.target.value) })
                  }
                  className="w-full min-h-[44px] px-3 rounded-xl border border-[#C7CBD1]/16 bg-[#0B0D10] text-[#F8FAFC] font-mono-data font-bold"
                />
              </div>
              <div>
                <label htmlFor="rule-dl" className="block text-xs font-semibold text-[#C7CBD1] mb-1">
                  Driving Test Alert (Days before test)
                </label>
                <input
                  id="rule-dl"
                  type="number"
                  min={1}
                  max={14}
                  value={rulesDraft.drivingTestReminderDays}
                  onChange={(e) =>
                    setRulesDraft({
                      ...rulesDraft,
                      drivingTestReminderDays: Number(e.target.value),
                    })
                  }
                  className="w-full min-h-[44px] px-3 rounded-xl border border-[#C7CBD1]/16 bg-[#0B0D10] text-[#F8FAFC] font-mono-data font-bold"
                />
              </div>

              <div>
                <label htmlFor="rule-p1" className="block text-xs font-semibold text-[#C7CBD1] mb-1">
                  Primary Phone / WhatsApp
                </label>
                <input
                  id="rule-p1"
                  type="text"
                  value={rulesDraft.phonePrimary}
                  onChange={(e) => setRulesDraft({ ...rulesDraft, phonePrimary: e.target.value })}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-[#C7CBD1]/16 bg-[#0B0D10] text-[#F8FAFC] font-mono-data"
                />
              </div>
              <div>
                <label htmlFor="rule-p2" className="block text-xs font-semibold text-[#C7CBD1] mb-1">
                  Secondary Phone
                </label>
                <input
                  id="rule-p2"
                  type="text"
                  value={rulesDraft.phoneSecondary}
                  onChange={(e) => setRulesDraft({ ...rulesDraft, phoneSecondary: e.target.value })}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-[#C7CBD1]/16 bg-[#0B0D10] text-[#F8FAFC] font-mono-data"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="rule-addr" className="block text-xs font-semibold text-[#C7CBD1] mb-1">
                  Shop Address (Included in every message footer)
                </label>
                <input
                  id="rule-addr"
                  type="text"
                  value={rulesDraft.shopAddress}
                  onChange={(e) => setRulesDraft({ ...rulesDraft, shopAddress: e.target.value })}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-[#C7CBD1]/16 bg-[#0B0D10] text-[#F8FAFC] text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="rule-url" className="block text-xs font-semibold text-[#C7CBD1] mb-1">
                  Website &amp; App Link (Included in every message footer)
                </label>
                <input
                  id="rule-url"
                  type="url"
                  value={rulesDraft.websiteUrl}
                  onChange={(e) => setRulesDraft({ ...rulesDraft, websiteUrl: e.target.value })}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-[#C7CBD1]/16 bg-[#0B0D10] text-[#F8FAFC] text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={savingRules}
              className="mac-btn inline-flex items-center gap-2 min-h-[48px] px-6 rounded-2xl bg-[#648CFF] hover:bg-[#7A9DFF] text-[#0B0D10] text-sm font-bold cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{savingRules ? 'Saving...' : 'Save Settings'}</span>
            </button>
          </form>

          <div className="lg:col-span-5 mac-card rounded-3xl p-6 space-y-4">
            <h2 className="text-lg font-bold text-[#F8FAFC]">Messaging &amp; Daily 9 AM Job</h2>
            <dl className="space-y-3 text-sm">
              <div className="flex items-center justify-between border-b border-[#C7CBD1]/10 pb-2">
                <dt className="text-[#8B93A1]">Daily Schedule</dt>
                <dd className="font-bold text-[#F8FAFC] font-mono-data">09:00 AM IST</dd>
              </div>
              <div className="flex items-center justify-between border-b border-[#C7CBD1]/10 pb-2">
                <dt className="text-[#8B93A1]">WhatsApp Cloud API</dt>
                <dd className="font-semibold text-[#A9C7E8]">
                  {dashboard.messaging.whatsappConfigured
                    ? 'Connected (Auto-send)'
                    : 'One-tap wa.me links active'}
                </dd>
              </div>
              <div className="flex items-center justify-between border-b border-[#C7CBD1]/10 pb-2">
                <dt className="text-[#8B93A1]">SMS Gateway (MSG91 / Fast2SMS)</dt>
                <dd className="font-semibold text-[#C6A878]">
                  {dashboard.messaging.smsConfigured
                    ? `Connected (${dashboard.messaging.smsProvider.toUpperCase()})`
                    : 'Configure in Secrets (.env)'}
                </dd>
              </div>
            </dl>
            <p className="text-xs text-[#8B93A1] leading-relaxed">
              To enable hands-free WhatsApp &amp; SMS delivery at 9 AM daily, add{' '}
              <code className="font-mono-data text-[#C7CBD1]">WHATSAPP_API_TOKEN</code>,{' '}
              <code className="font-mono-data text-[#C7CBD1]">WHATSAPP_PHONE_NUMBER_ID</code>, or{' '}
              <code className="font-mono-data text-[#C7CBD1]">FAST2SMS_API_KEY</code> /{' '}
              <code className="font-mono-data text-[#C7CBD1]">MSG91_AUTH_KEY</code> in Secrets. Full
              instructions are in <code className="font-mono-data text-[#C7CBD1]">DEPLOY_GUIDE.md</code>.
            </p>
            <button
              type="button"
              disabled={exporting}
              onClick={() => handleExportExcel(true)}
              className="mac-btn w-full min-h-[44px] px-4 rounded-xl bg-[#242830] hover:bg-[#2F3540] border border-[#C6A878]/35 text-[#C6A878] text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>{exporting ? 'Exporting Backup...' : 'Download Full Backup (.xls)'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Detail & Walk-in Modals */}
      {selectedAppId !== null && dashboard && (
        <AdminApplicationModal
          applicationId={selectedAppId}
          settings={dashboard.settings}
          t={t}
          onClose={() => setSelectedAppId(null)}
          onUpdated={() => loadDashboard()}
        />
      )}

      {showWalkIn && dashboard && (
        <AdminWalkInModal
          services={dashboard.services}
          onClose={() => setShowWalkIn(false)}
          onCreated={() => loadDashboard()}
        />
      )}
    </section>
  );
};
