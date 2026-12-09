import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Bookmark,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileCheck2,
  HelpCircle,
  Search,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { DOMAIN_LABELS } from '../constants/uiCopy';
import type {
  CitizenProfile,
  EligibilityEvaluation,
  GovernmentScheme,
  LanguageCode,
  SchemeDomain,
} from '../types/janaseva';

interface SchemesCatalogProps {
  schemes: GovernmentScheme[];
  evaluations: EligibilityEvaluation[];
  savedSchemeIds: string[];
  language: LanguageCode;
  profile: CitizenProfile;
  onToggleSave: (schemeId: string) => Promise<void>;
  onOpenProfileDrawer: () => void;
  onEscalateScheme: (summary: string, schemeId: string) => Promise<void>;
}

export const SchemesCatalog: React.FC<SchemesCatalogProps> = ({
  schemes,
  evaluations,
  savedSchemeIds,
  language,
  profile,
  onToggleSave,
  onOpenProfileDrawer,
  onEscalateScheme,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [domainFilter, setDomainFilter] = useState<SchemeDomain | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<
    'all' | 'POTENTIALLY_ELIGIBLE' | 'saved'
  >('all');
  const [expandedId, setExpandedId] = useState<string | null>(schemes[0]?.id ?? null);
  const [escalatedSchemeId, setEscalatedSchemeId] = useState<string | null>(null);

  const evalBySchemeId = useMemo(() => {
    const map = new Map<string, EligibilityEvaluation>();
    for (const ev of evaluations) {
      map.set(ev.schemeId, ev);
    }
    return map;
  }, [evaluations]);

  const filteredSchemes = useMemo(() => {
    return schemes.filter((s) => {
      if (domainFilter !== 'all' && s.domain !== domainFilter) return false;
      const ev = evalBySchemeId.get(s.id);
      if (
        statusFilter === 'POTENTIALLY_ELIGIBLE' &&
        ev?.status !== 'POTENTIALLY_ELIGIBLE'
      ) {
        return false;
      }
      if (statusFilter === 'saved' && !savedSchemeIds.includes(s.id)) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matches =
          s.name.toLowerCase().includes(q) ||
          s.department.toLowerCase().includes(q) ||
          s.benefitSummary.toLowerCase().includes(q) ||
          Object.values(s.localizedNames).some((ln) => ln.toLowerCase().includes(q));
        if (!matches) return false;
      }
      return true;
    });
  }, [schemes, domainFilter, statusFilter, searchQuery, evalBySchemeId, savedSchemeIds]);

  const eligibleCount = evaluations.filter(
    (e) => e.status === 'POTENTIALLY_ELIGIBLE'
  ).length;

  return (
    <div className="space-y-6">
      {/* Header Summary Bar */}
      <div className="flex flex-wrap items-end justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6">
        <div>
          <h1 className="font-display text-2xl font-semibold text-slate-900">
            Verified Government Scheme Directory
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Evaluated live against {profile.name}&apos;s profile ({profile.district},{' '}
            {profile.state} · {profile.occupation?.replace('_', ' ') || 'Citizen'}).{' '}
            <span className="font-semibold tabular-nums text-emerald-700">
              {eligibleCount} potentially eligible
            </span>{' '}
            of {schemes.length} verified records.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              setStatusFilter((prev) =>
                prev === 'POTENTIALLY_ELIGIBLE' ? 'all' : 'POTENTIALLY_ELIGIBLE'
              )
            }
            className={`rounded-lg px-3.5 py-2 text-xs font-medium whitespace-nowrap transition-colors ${
              statusFilter === 'POTENTIALLY_ELIGIBLE'
                ? 'bg-emerald-700 text-white'
                : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            Potentially Eligible ({eligibleCount})
          </button>
          <button
            type="button"
            onClick={() =>
              setStatusFilter((prev) => (prev === 'saved' ? 'all' : 'saved'))
            }
            className={`rounded-lg px-3.5 py-2 text-xs font-medium whitespace-nowrap transition-colors ${
              statusFilter === 'saved'
                ? 'bg-blue-700 text-white'
                : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            Saved ({savedSchemeIds.length})
          </button>
          <button
            type="button"
            onClick={onOpenProfileDrawer}
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 whitespace-nowrap hover:bg-slate-50"
          >
            Update Profile
          </button>
        </div>
      </div>

      {/* Search + Domain Filter Controls */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1 lg:max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search schemes, departments, or benefits..."
            className="h-10 w-full rounded-lg border border-slate-300 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
          {(Object.keys(DOMAIN_LABELS) as (SchemeDomain | 'all')[]).map((domain) => (
            <button
              key={domain}
              type="button"
              onClick={() => setDomainFilter(domain)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                domainFilter === domain
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {DOMAIN_LABELS[domain]}
            </button>
          ))}
        </div>
      </div>

      {/* Scheme List */}
      {filteredSchemes.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
          <p className="text-sm font-medium text-slate-900">
            No schemes match the active search or filter criteria.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setDomainFilter('all');
              setStatusFilter('all');
            }}
            className="mt-3 rounded-lg bg-blue-700 px-4 py-2 text-xs font-medium text-white hover:bg-blue-800"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredSchemes.map((scheme) => {
            const ev = evalBySchemeId.get(scheme.id);
            const isExpanded = expandedId === scheme.id;
            const isSaved = savedSchemeIds.includes(scheme.id);
            const localizedName = scheme.localizedNames[language] || scheme.name;
            const localizedSummary =
              scheme.localizedBenefitSummaries[language] || scheme.benefitSummary;

            return (
              <article
                key={scheme.id}
                className="overflow-hidden rounded-xl border border-slate-200 bg-white"
              >
                <div className="p-5">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <p className="text-xs text-slate-500">
                        {DOMAIN_LABELS[scheme.domain]} · {scheme.level} · {scheme.department} ·
                        Rule v{scheme.ruleVersion} · Verified{' '}
                        <span className="font-mono tabular-nums">
                          {scheme.lastVerifiedAt.slice(0, 10)}
                        </span>
                      </p>
                      <h2 className="mt-1 font-display text-lg font-semibold text-slate-900">
                        {localizedName}
                      </h2>
                      <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                        {localizedSummary}
                      </p>
                    </div>

                    <div className="flex shrink-0 flex-col items-end gap-2">
                      {ev?.status === 'POTENTIALLY_ELIGIBLE' && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                          <CheckCircle2 className="h-4 w-4" />
                          Potentially Eligible
                        </span>
                      )}
                      {ev?.status === 'NOT_ELIGIBLE_BASED_ON_AVAILABLE_RULES' && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700">
                          <XCircle className="h-4 w-4" />
                          Not Eligible
                        </span>
                      )}
                      {ev?.status === 'NEEDS_MORE_INFORMATION' && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700">
                          <HelpCircle className="h-4 w-4" />
                          {scheme.status !== 'verified'
                            ? 'Pending Verifier Review'
                            : 'Needs More Info'}
                        </span>
                      )}

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onToggleSave(scheme.id)}
                          aria-label={isSaved ? 'Remove bookmark' : 'Save scheme'}
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                            isSaved
                              ? 'border-blue-200 bg-blue-50 text-blue-800'
                              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <Bookmark
                            className={`h-3.5 w-3.5 ${isSaved ? 'fill-current' : ''}`}
                          />
                          {isSaved ? 'Saved' : 'Save'}
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            setExpandedId(isExpanded ? null : scheme.id)
                          }
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 whitespace-nowrap hover:bg-slate-50"
                        >
                          {isExpanded ? 'Hide Details' : 'Rules & Documents'}
                          {isExpanded ? (
                            <ChevronUp className="h-3.5 w-3.5" />
                          ) : (
                            <ChevronDown className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {isExpanded && (
                  <div className="grid grid-cols-1 gap-6 border-t border-slate-200 bg-slate-50/70 p-5 lg:grid-cols-2">
                    {/* Deterministic Rule Check Breakdown */}
                    <div>
                      <h3 className="text-xs font-semibold text-slate-900">
                        Rule-Based Eligibility Breakdown (v{scheme.ruleVersion})
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {scheme.freshnessNote}
                      </p>

                      <div className="mt-3 space-y-2 text-xs">
                        {ev?.passedRules.map((r) => (
                          <div
                            key={r.ruleId}
                            className="flex items-start justify-between gap-2 rounded-lg border border-emerald-200 bg-white px-3 py-2"
                          >
                            <div>
                              <p className="font-medium text-emerald-800">✓ {r.label}</p>
                              <p className="text-slate-500">{r.clauseReference}</p>
                            </div>
                            <span className="font-mono tabular-nums text-slate-700">
                              {String(r.actualValue)}
                            </span>
                          </div>
                        ))}
                        {ev?.failedRules.map((r) => (
                          <div
                            key={r.ruleId}
                            className="flex items-start justify-between gap-2 rounded-lg border border-red-200 bg-white px-3 py-2"
                          >
                            <div>
                              <p className="font-medium text-red-800">✕ {r.label}</p>
                              <p className="text-slate-500">
                                Expected: {r.expectedDescription} · {r.clauseReference}
                              </p>
                            </div>
                            <span className="font-mono tabular-nums text-red-700">
                              {String(r.actualValue)}
                            </span>
                          </div>
                        ))}
                        {ev?.missingFields.map((r) => (
                          <div
                            key={r.ruleId}
                            className="flex items-start justify-between gap-2 rounded-lg border border-amber-200 bg-white px-3 py-2"
                          >
                            <div>
                              <p className="font-medium text-amber-800">? {r.label}</p>
                              <p className="text-slate-500">
                                Missing attribute: {r.field}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={onOpenProfileDrawer}
                              className="font-medium text-blue-700 hover:underline"
                            >
                              Provide
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Document Checklist & Official Channel */}
                    <div className="flex flex-col justify-between">
                      <div>
                        <h3 className="text-xs font-semibold text-slate-900">
                          Required Document Checklist
                        </h3>
                        <ul className="mt-2.5 space-y-2 text-xs text-slate-700">
                          {scheme.requiredDocuments.map((doc, idx) => (
                            <li
                              key={idx}
                              className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2"
                            >
                              <FileCheck2 className="h-3.5 w-3.5 shrink-0 text-blue-700" />
                              <span>{doc}</span>
                            </li>
                          ))}
                        </ul>

                        <div className="mt-4 text-xs text-slate-600">
                          <span className="font-medium text-slate-900">
                            Application Channel:{' '}
                          </span>
                          {scheme.applicationChannel}
                        </div>
                      </div>

                      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
                        <button
                          type="button"
                          disabled={escalatedSchemeId === scheme.id}
                          onClick={async () => {
                            await onEscalateScheme(
                              `Citizen requested CSC operator assistance for ${scheme.name} (${scheme.code}).`,
                              scheme.id
                            );
                            setEscalatedSchemeId(scheme.id);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 disabled:border-emerald-200 disabled:bg-emerald-50 disabled:text-emerald-800"
                        >
                          <UserCheck className="h-3.5 w-3.5" />
                          {escalatedSchemeId === scheme.id
                            ? 'Sent to CSC Desk'
                            : 'Request CSC Assistance'}
                        </button>

                        <a
                          href={scheme.officialUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white whitespace-nowrap hover:bg-blue-800"
                        >
                          Proceed to Official Portal
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </a>
                      </div>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
