import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Megaphone,
  Plus,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { DOMAIN_LABELS } from '../constants/uiCopy';
import type {
  AuditLogEntry,
  GovernmentScheme,
  PublicCampaign,
  SchemeDomain,
  UserRole,
} from '../types/janaseva';

interface GovernanceConsoleProps {
  schemes: GovernmentScheme[];
  campaigns: PublicCampaign[];
  auditLogs: AuditLogEntry[];
  userRole: UserRole;
  onVerifyScheme: (
    schemeId: string,
    status: 'verified' | 'needs_review' | 'outdated',
    freshnessNote?: string
  ) => Promise<void>;
  onRunFreshnessScan: () => Promise<
    {
      schemeId: string;
      code: string;
      name: string;
      status: string;
      daysSinceVerified: number;
      linkReachable: boolean;
    }[]
  >;
  onCreateScheme: (payload: {
    name: string;
    department: string;
    domain: SchemeDomain;
    level: 'Central' | 'State (Karnataka)';
    benefitSummary: string;
    officialUrl: string;
  }) => Promise<void>;
}

export const GovernanceConsole: React.FC<GovernanceConsoleProps> = ({
  schemes,
  campaigns,
  auditLogs,
  userRole,
  onVerifyScheme,
  onRunFreshnessScan,
  onCreateScheme,
}) => {
  const [scanning, setScanning] = useState(false);
  const [scanSummary, setScanSummary] = useState<string | null>(null);
  const [showAddScheme, setShowAddScheme] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDept, setNewDept] = useState('');
  const [newDomain, setNewDomain] = useState<SchemeDomain>('agriculture');
  const [newLevel, setNewLevel] = useState<'Central' | 'State (Karnataka)'>('State (Karnataka)');
  const [newBenefit, setNewBenefit] = useState('');
  const [newUrl, setNewUrl] = useState('https://sevasindhu.karnataka.gov.in/');

  const canModifyRules =
    userRole === 'scheme_verifier' || userRole === 'department_admin';

  const pendingReviewCount = schemes.filter((s) => s.status !== 'verified').length;

  async function handleFreshnessScan() {
    setScanning(true);
    try {
      const res = await onRunFreshnessScan();
      const reviewItems = res.filter((r) => r.status !== 'verified').length;
      setScanSummary(
        `Scanned ${res.length} scheme records: ${
          res.length - reviewItems
        } verified current, ${reviewItems} flagged for verifier review.`
      );
    } finally {
      setScanning(false);
    }
  }

  async function handleSubmitNewScheme(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim() || !newDept.trim()) return;
    await onCreateScheme({
      name: newName.trim(),
      department: newDept.trim(),
      domain: newDomain,
      level: newLevel,
      benefitSummary: newBenefit.trim() || 'Draft scheme pending department approval.',
      officialUrl: newUrl.trim(),
    });
    setNewName('');
    setNewDept('');
    setNewBenefit('');
    setShowAddScheme(false);
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6">
        <div>
          <h1 className="font-display text-2xl font-semibold text-slate-900">
            Scheme Governance, Freshness & Audit Console
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Human-in-the-loop verification workflow: Content Draft → Scheme Verifier Review → Department Approval → Published Rule Version.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={scanning}
            onClick={handleFreshnessScan}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 whitespace-nowrap hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${scanning ? 'animate-spin' : ''}`} />
            {scanning ? 'Scanning...' : 'Run Freshness Scan'}
          </button>

          <button
            type="button"
            onClick={() => setShowAddScheme((p) => !p)}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white whitespace-nowrap hover:bg-blue-800"
          >
            <Plus className="h-3.5 w-3.5" />
            Submit Draft Scheme
          </button>
        </div>
      </div>

      {!canModifyRules && (
        <div className="rounded-xl border border-slate-200 bg-slate-100 px-4 py-3 text-xs text-slate-700">
          RBAC Notice: You are viewing Governance in <strong className="text-slate-900">{userRole.replace('_', ' ')}</strong> mode. Switch to <strong className="text-slate-900">Scheme Verifier</strong> or <strong className="text-slate-900">Department Admin</strong> in the left sidebar to approve or flag scheme rules.
        </div>
      )}

      {scanSummary && (
        <div className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-xs font-medium text-blue-900">
          {scanSummary}
        </div>
      )}

      {/* Submit Draft Scheme */}
      {showAddScheme && (
        <form
          onSubmit={handleSubmitNewScheme}
          className="rounded-xl border border-slate-200 bg-white p-5"
        >
          <h2 className="font-display text-base font-semibold text-slate-900">
            Ingest New Government Scheme (Enters Review Queue)
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Scheme Name</span>
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g., Karnataka Anna Bhagya DBT"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Department</span>
              <input
                type="text"
                required
                value={newDept}
                onChange={(e) => setNewDept(e.target.value)}
                placeholder="e.g., Food, Civil Supplies & Consumer Affairs"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Domain</span>
              <select
                value={newDomain}
                onChange={(e) => setNewDomain(e.target.value as SchemeDomain)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
              >
                {(Object.keys(DOMAIN_LABELS) as (SchemeDomain | 'all')[])
                  .filter((d) => d !== 'all')
                  .map((d) => (
                    <option key={d} value={d}>
                      {DOMAIN_LABELS[d]}
                    </option>
                  ))}
              </select>
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Official Source URL</span>
              <input
                type="url"
                required
                value={newUrl}
                onChange={(e) => setNewUrl(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Government Level</span>
              <select
                value={newLevel}
                onChange={(e) =>
                  setNewLevel(e.target.value as 'Central' | 'State (Karnataka)')
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
              >
                <option value="State (Karnataka)">State (Karnataka)</option>
                <option value="Central">Central</option>
              </select>
            </label>
            <label className="block sm:col-span-2">
              <span className="text-xs font-medium text-slate-700">Verified Guideline Summary</span>
              <textarea
                rows={2}
                value={newBenefit}
                onChange={(e) => setNewBenefit(e.target.value)}
                placeholder="Summarize benefit amount, eligibility criteria, and official portal..."
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
              />
            </label>
          </div>
          <div className="mt-4 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowAddScheme(false)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800"
            >
              Submit for Verification
            </button>
          </div>
        </form>
      )}

      {/* Scheme Verification Matrix */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Scheme Rule & Freshness Verification Table
            </h2>
            <p className="text-xs text-slate-500">
              <span className="font-mono tabular-nums">{pendingReviewCount}</span> scheme(s) currently require human verifier sign-off
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
              <tr>
                <th className="px-4 py-3 font-medium">Code</th>
                <th className="px-4 py-3 font-medium">Scheme & Department</th>
                <th className="px-4 py-3 font-medium">Rule Ver.</th>
                <th className="px-4 py-3 font-medium">Last Verified</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 text-right font-medium">Verifier Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {schemes.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-mono tabular-nums text-slate-700">
                    {s.code}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-slate-900">{s.name}</p>
                    <p className="text-slate-500">{s.freshnessNote}</p>
                  </td>
                  <td className="px-4 py-3 font-mono tabular-nums text-slate-700">
                    v{s.ruleVersion}
                  </td>
                  <td className="px-4 py-3 font-mono tabular-nums text-slate-600">
                    {s.lastVerifiedAt.slice(0, 10)}
                  </td>
                  <td className="px-4 py-3">
                    {s.status === 'verified' ? (
                      <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Verified
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        {s.status === 'needs_review' ? 'Needs Review' : 'Outdated'}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {s.status !== 'verified' ? (
                      <button
                        type="button"
                        disabled={!canModifyRules}
                        onClick={() => onVerifyScheme(s.id, 'verified')}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-medium text-white whitespace-nowrap hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <ShieldCheck className="h-3.5 w-3.5" />
                        Approve & Publish
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={!canModifyRules}
                        onClick={() =>
                          onVerifyScheme(
                            s.id,
                            'needs_review',
                            'Flagged manually for periodic circular verification.'
                          )
                        }
                        className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 whitespace-nowrap hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        Flag for Review
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Public Campaign Alignments & Audit Log Split */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Public Campaigns */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-5">
          <div className="flex items-center gap-2">
            <Megaphone className="h-4 w-4 text-blue-700" />
            <h2 className="font-display text-base font-semibold text-slate-900">
              Public Campaign Alignments
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            Active district outreach drives mapped to verified scheme eligibility rules
          </p>

          <div className="mt-4 space-y-3">
            {campaigns.map((camp) => (
              <div
                key={camp.id}
                className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold text-slate-900">{camp.title}</p>
                  <span className="font-medium text-emerald-700">{camp.status}</span>
                </div>
                <p className="mt-1 text-slate-600">{camp.targetAudience}</p>
                <p className="mt-1.5 text-slate-500">
                  {camp.districtFocus} · Active until{' '}
                  <span className="font-mono tabular-nums">{camp.activeUntil}</span>
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Audit Trail */}
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white lg:col-span-7">
          <div className="border-b border-slate-200 px-5 py-3.5">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Audit & Decision Traceability Log
            </h2>
            <p className="text-xs text-slate-500">
              Immutable record of rule evaluations, DPDP consent changes, AI abstentions, and verifier sign-offs
            </p>
          </div>
          <div className="max-h-96 overflow-y-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Timestamp</th>
                  <th className="px-4 py-2.5 font-medium">Actor</th>
                  <th className="px-4 py-2.5 font-medium">Action & Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {auditLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="px-4 py-2.5 font-mono whitespace-nowrap tabular-nums text-slate-500">
                      {log.timestamp.slice(0, 16).replace('T', ' ')}
                    </td>
                    <td className="px-4 py-2.5">
                      <p className="font-medium text-slate-900">{log.actorName}</p>
                      <p className="text-slate-500">{log.actorRole}</p>
                    </td>
                    <td className="px-4 py-2.5">
                      <p className="font-mono text-slate-800">{log.action}</p>
                      <p className="text-slate-600">{log.details}</p>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
};
