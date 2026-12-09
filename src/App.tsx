import React, { useCallback, useEffect, useState } from 'react';
import {
  BookOpen,
  ClipboardCheck,
  Headset,
  Menu,
  MessageSquare,
  Shield,
  Users,
  X,
} from 'lucide-react';
import { AssistantWorkspace } from './components/AssistantWorkspace';
import { CitizenProfileDrawer } from './components/CitizenProfileDrawer';
import { CscCaseDesk } from './components/CscCaseDesk';
import { FamilyBenefitMap } from './components/FamilyBenefitMap';
import { GovernanceConsole } from './components/GovernanceConsole';
import { SchemesCatalog } from './components/SchemesCatalog';
import { LANGUAGES, UI_STRINGS } from './constants/uiCopy';
import type {
  AuditLogEntry,
  CitizenProfile,
  EligibilityEvaluation,
  FamilyBenefitReport,
  FamilyMember,
  GovernmentScheme,
  LanguageCode,
  PublicCampaign,
  SchemeDomain,
  ServiceCase,
  ServiceCaseStage,
  ServiceCaseType,
  UserRole,
} from './types/janaseva';

type AppTab = 'assistant' | 'schemes' | 'family' | 'cases' | 'governance';

const ROLES: { id: UserRole; label: string }[] = [
  { id: 'citizen', label: 'Citizen' },
  { id: 'csc_operator', label: 'CSC Operator' },
  { id: 'scheme_verifier', label: 'Scheme Verifier' },
  { id: 'department_admin', label: 'Department Admin' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('assistant');
  const [userRole, setUserRole] = useState<UserRole>('citizen');
  const [language, setLanguage] = useState<LanguageCode>('kn');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileDrawerOpen, setProfileDrawerOpen] = useState(false);

  const [profile, setProfile] = useState<CitizenProfile | null>(null);
  const [savedSchemeIds, setSavedSchemeIds] = useState<string[]>([]);
  const [schemes, setSchemes] = useState<GovernmentScheme[]>([]);
  const [evaluations, setEvaluations] = useState<EligibilityEvaluation[]>([]);
  const [familyMembers, setFamilyMembers] = useState<FamilyMember[]>([]);
  const [familyReport, setFamilyReport] = useState<FamilyBenefitReport | null>(null);
  const [cases, setCases] = useState<ServiceCase[]>([]);
  const [campaigns, setCampaigns] = useState<PublicCampaign[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg((cur) => (cur === msg ? null : cur)), 3600);
  }, []);

  const refreshAllData = useCallback(async (langOverride?: LanguageCode) => {
    const activeLang = langOverride || language;
    const [profRes, schRes, famRes, caseRes, campRes, audRes] = await Promise.all([
      fetch('/api/profile').then((r) => r.json()),
      fetch(`/api/schemes?lang=${activeLang}`).then((r) => r.json()),
      fetch('/api/family').then((r) => r.json()),
      fetch('/api/cases').then((r) => r.json()),
      fetch('/api/campaigns').then((r) => r.json()),
      fetch('/api/admin/audit').then((r) => r.json()),
    ]);

    if (profRes.profile) {
      setProfile(profRes.profile);
      setSavedSchemeIds(profRes.savedSchemeIds || []);
    }
    if (schRes.schemes) {
      setSchemes(schRes.schemes);
      setEvaluations(schRes.evaluations || []);
    }
    if (famRes.members) {
      setFamilyMembers(famRes.members);
      setFamilyReport(famRes.report || null);
    }
    if (caseRes.cases) setCases(caseRes.cases);
    if (campRes.campaigns) setCampaigns(campRes.campaigns);
    if (audRes.auditLogs) setAuditLogs(audRes.auditLogs);
  }, [language]);

  useEffect(() => {
    refreshAllData()
      .catch((err) => console.error('Initial data load failed:', err))
      .finally(() => setLoadingInitial(false));
  }, [refreshAllData]);

  async function handleLanguageChange(nextLang: LanguageCode) {
    setLanguage(nextLang);
    if (profile) {
      await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ preferredLanguage: nextLang }),
      });
    }
    await refreshAllData(nextLang);
  }

  async function handleSaveProfile(updates: Partial<CitizenProfile>) {
    const res = await fetch('/api/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates),
    });
    const data = await res.json();
    if (data.profile) setProfile(data.profile);
    await refreshAllData();
    showToast('Citizen profile updated and all scheme rules re-evaluated.');
  }

  async function handleToggleConsent(granted: boolean) {
    const res = await fetch('/api/consent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ granted }),
    });
    const data = await res.json();
    if (data.profile) setProfile(data.profile);
    await refreshAllData();
    showToast(granted ? 'DPDP profiling consent active.' : 'DPDP consent paused.');
  }

  async function handleToggleSaveScheme(schemeId: string) {
    const res = await fetch('/api/saved-schemes/toggle', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ schemeId }),
    });
    const data = await res.json();
    if (data.savedSchemeIds) setSavedSchemeIds(data.savedSchemeIds);
  }

  async function handleAddFamilyMember(member: Omit<FamilyMember, 'id'>) {
    const res = await fetch('/api/family', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(member),
    });
    const data = await res.json();
    if (data.members) {
      setFamilyMembers(data.members);
      setFamilyReport(data.report);
      showToast('Family member added and household benefits evaluated.');
    }
  }

  async function handleRemoveFamilyMember(id: string) {
    const res = await fetch(`/api/family/${id}`, { method: 'DELETE' });
    const data = await res.json();
    if (data.members) {
      setFamilyMembers(data.members);
      setFamilyReport(data.report);
    }
  }

  async function handleCreateCase(payload: {
    caseType: ServiceCaseType;
    priority: ServiceCase['priority'];
    summary: string;
    relatedSchemeId?: string;
    channel: 'CSC Kiosk' | 'Web Chat';
  }) {
    const res = await fetch('/api/cases', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (data.cases) {
      setCases(data.cases);
      await refreshAllData();
      showToast(`Case ${data.serviceCase?.id || ''} routed to CSC Operator Desk.`);
    }
  }

  async function handleUpdateCase(
    caseId: string,
    updates: {
      stage?: ServiceCaseStage;
      priority?: ServiceCase['priority'];
      assignedSpecialist?: string;
      note?: string;
      satisfactionRating?: number;
    }
  ) {
    const res = await fetch(`/api/cases/${caseId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...updates,
        actorRole: userRole,
      }),
    });
    const data = await res.json();
    if (data.cases) {
      setCases(data.cases);
      await refreshAllData();
    }
  }

  async function handleVerifyScheme(
    schemeId: string,
    status: 'verified' | 'needs_review' | 'outdated',
    freshnessNote?: string
  ) {
    await fetch(`/api/admin/schemes/${schemeId}/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, freshnessNote }),
    });
    await refreshAllData();
    showToast(
      status === 'verified'
        ? 'Scheme approved and published for citizen recommendations.'
        : 'Scheme flagged for verifier review.'
    );
  }

  async function handleRunFreshnessScan() {
    const res = await fetch('/api/admin/freshness-scan', { method: 'POST' });
    const data = await res.json();
    await refreshAllData();
    return data.results || [];
  }

  async function handleCreateScheme(payload: {
    name: string;
    department: string;
    domain: SchemeDomain;
    level: 'Central' | 'State (Karnataka)';
    benefitSummary: string;
    officialUrl: string;
  }) {
    await fetch('/api/admin/schemes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    await refreshAllData();
    showToast('New scheme submitted to Governance Verification Queue.');
  }

  const strings = UI_STRINGS[language];

  const navItems: { id: AppTab; label: string; icon: React.ReactNode; count?: number }[] = [
    { id: 'assistant', label: strings.navAssistant, icon: <MessageSquare className="h-4 w-4" /> },
    {
      id: 'schemes',
      label: strings.navSchemes,
      icon: <BookOpen className="h-4 w-4" />,
      count: schemes.length,
    },
    {
      id: 'family',
      label: strings.navFamily,
      icon: <Users className="h-4 w-4" />,
      count: familyMembers.length,
    },
    {
      id: 'cases',
      label: strings.navCases,
      icon: <Headset className="h-4 w-4" />,
      count: cases.length,
    },
    {
      id: 'governance',
      label: strings.navGovernance,
      icon: <ClipboardCheck className="h-4 w-4" />,
    },
  ];

  const currentBreadcrumb =
    navItems.find((n) => n.id === activeTab)?.label || 'Assistant';

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      {/* Desktop Left Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-white lg:flex">
        <div className="flex h-16 items-center border-b border-slate-200 px-6">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('assistant');
            }}
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            Janaseva AI
          </a>
        </div>

        <nav className="flex-1 space-y-1 p-4" aria-label="Primary sections">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex w-full items-center justify-between rounded-lg px-3.5 py-2.5 text-sm font-medium whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-blue-50 text-blue-800'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  {item.icon}
                  <span>{item.label}</span>
                </span>
                {typeof item.count === 'number' && (
                  <span className="font-mono text-xs tabular-nums text-slate-500">
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* RBAC Role Switcher */}
        <div className="border-t border-slate-200 p-4">
          <label className="block">
            <span className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
              <Shield className="h-3.5 w-3.5 text-slate-500" />
              Active Workspace Role
            </span>
            <select
              value={userRole}
              onChange={(e) => {
                const nextRole = e.target.value as UserRole;
                setUserRole(nextRole);
                if (nextRole === 'csc_operator') setActiveTab('cases');
                if (nextRole === 'scheme_verifier' || nextRole === 'department_admin') {
                  setActiveTab('governance');
                }
              }}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-medium text-slate-900 focus:border-blue-700 focus:outline-none"
            >
              {ROLES.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </aside>

      {/* Mobile Drawer Navigation */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-50 flex w-64 flex-col bg-white shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5">
              <span className="font-display text-lg font-bold text-slate-900">
                Janaseva AI
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"
                aria-label="Close navigation"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 p-4">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`flex w-full items-center justify-between rounded-lg px-3.5 py-2.5 text-sm font-medium ${
                    activeTab === item.id
                      ? 'bg-blue-50 text-blue-800'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    {item.icon}
                    <span>{item.label}</span>
                  </span>
                </button>
              ))}
            </nav>
            <div className="border-t border-slate-200 p-4">
              <select
                aria-label="Active Workspace Role"
                value={userRole}
                onChange={(e) => setUserRole(e.target.value as UserRole)}
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-medium text-slate-900"
              >
                {ROLES.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar Contract: Breadcrumb + Language Selector + Primary Profile Action */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-2 truncate text-sm">
              <span className="font-medium text-slate-500 hidden sm:inline">
                Janaseva AI
              </span>
              <span className="text-slate-300 hidden sm:inline">/</span>
              <span className="font-semibold text-slate-900 truncate">
                {currentBreadcrumb}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {/* Language Segmented Selector */}
            <div
              className="hidden sm:flex items-center gap-0.5 rounded-lg bg-slate-100 p-1"
              role="group"
              aria-label="Select interface language"
            >
              {LANGUAGES.map((l) => (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => handleLanguageChange(l.code)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                    language === l.code
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {l.native}
                </button>
              ))}
            </div>

            <select
              aria-label="Select interface language"
              value={language}
              onChange={(e) => handleLanguageChange(e.target.value as LanguageCode)}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-900 sm:hidden"
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.native}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setProfileDrawerOpen(true)}
              className="rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white whitespace-nowrap shrink-0 transition-colors hover:bg-slate-800"
            >
              Citizen Profile
            </button>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="mx-auto w-full max-w-[1240px] flex-1 p-4 sm:p-6">
          {loadingInitial || !profile ? (
            <div className="space-y-4">
              <div className="h-44 rounded-xl border border-slate-200 bg-white p-6" />
              <div className="h-72 rounded-xl border border-slate-200 bg-white p-6" />
            </div>
          ) : (
            <>
              {activeTab === 'assistant' && (
                <AssistantWorkspace
                  language={language}
                  profile={profile}
                  onLanguageChange={handleLanguageChange}
                  onProfileUpdated={(updated) => {
                    setProfile(updated);
                    refreshAllData(updated.preferredLanguage);
                  }}
                  onOpenProfileDrawer={() => setProfileDrawerOpen(true)}
                  onEscalateToCsc={async (summary, schemeId) => {
                    await handleCreateCase({
                      caseType: 'Social Program Assistance',
                      priority: 'High',
                      summary,
                      relatedSchemeId: schemeId,
                      channel: 'Web Chat',
                    });
                  }}
                />
              )}

              {activeTab === 'schemes' && (
                <SchemesCatalog
                  schemes={schemes}
                  evaluations={evaluations}
                  savedSchemeIds={savedSchemeIds}
                  language={language}
                  profile={profile}
                  onToggleSave={handleToggleSaveScheme}
                  onOpenProfileDrawer={() => setProfileDrawerOpen(true)}
                  onEscalateScheme={async (summary, schemeId) => {
                    await handleCreateCase({
                      caseType: 'Social Program Assistance',
                      priority: 'Standard',
                      summary,
                      relatedSchemeId: schemeId,
                      channel: 'Web Chat',
                    });
                  }}
                />
              )}

              {activeTab === 'family' && (
                <FamilyBenefitMap
                  members={familyMembers}
                  report={familyReport}
                  onAddMember={handleAddFamilyMember}
                  onRemoveMember={handleRemoveFamilyMember}
                />
              )}

              {activeTab === 'cases' && (
                <CscCaseDesk
                  cases={cases}
                  schemes={schemes}
                  onCreateCase={handleCreateCase}
                  onUpdateCase={handleUpdateCase}
                />
              )}

              {activeTab === 'governance' && (
                <GovernanceConsole
                  schemes={schemes}
                  campaigns={campaigns}
                  auditLogs={auditLogs}
                  userRole={userRole}
                  onVerifyScheme={handleVerifyScheme}
                  onRunFreshnessScan={handleRunFreshnessScan}
                  onCreateScheme={handleCreateScheme}
                />
              )}
            </>
          )}
        </main>

        {/* Quiet Footer */}
        <footer className="border-t border-slate-200 bg-white px-6 py-4 text-xs text-slate-500">
          <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-2">
            <span>
              Janaseva AI · Citizen Welfare Discovery & Assisted Delivery (Karnataka Prototype)
            </span>
            <span>
              Preliminary guidance only — official eligibility decisions remain with Government Departments.
            </span>
          </div>
        </footer>
      </div>

      {/* Citizen Profile & DPDP Consent Drawer */}
      {profile && (
        <CitizenProfileDrawer
          open={profileDrawerOpen}
          profile={profile}
          onClose={() => setProfileDrawerOpen(false)}
          onSave={handleSaveProfile}
          onToggleConsent={handleToggleConsent}
        />
      )}

      {/* Non-blocking Feedback Toast */}
      {toastMsg && (
        <div
          role="status"
          className="fixed right-5 bottom-5 z-50 rounded-lg border border-slate-800 bg-slate-900 px-4 py-2.5 text-xs font-medium text-white shadow-lg"
        >
          {toastMsg}
        </div>
      )}
    </div>
  );
}
