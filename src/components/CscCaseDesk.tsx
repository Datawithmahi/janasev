import React, { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  MessageSquarePlus,
  Plus,
  UserCheck,
} from 'lucide-react';
import { CASE_STAGES } from '../constants/uiCopy';
import type {
  GovernmentScheme,
  ServiceCase,
  ServiceCaseStage,
  ServiceCaseType,
} from '../types/janaseva';

interface CscCaseDeskProps {
  cases: ServiceCase[];
  schemes: GovernmentScheme[];
  onCreateCase: (payload: {
    caseType: ServiceCaseType;
    priority: ServiceCase['priority'];
    summary: string;
    relatedSchemeId?: string;
    channel: 'CSC Kiosk' | 'Web Chat';
  }) => Promise<void>;
  onUpdateCase: (
    caseId: string,
    updates: {
      stage?: ServiceCaseStage;
      priority?: ServiceCase['priority'];
      assignedSpecialist?: string;
      note?: string;
      satisfactionRating?: number;
    }
  ) => Promise<void>;
}

const SPECIALISTS = [
  'Meera Sharma (CSC Coordinator)',
  'Dr. Kavitha Rao (Arogya Mitra Liaison)',
  'Raghavendra Kulkarni (Social Welfare Officer)',
  'Suresh Gowda (Agriculture & FRUITS Cell)',
];

export const CscCaseDesk: React.FC<CscCaseDeskProps> = ({
  cases,
  schemes,
  onCreateCase,
  onUpdateCase,
}) => {
  const [selectedCaseId, setSelectedCaseId] = useState<string>(cases[0]?.id ?? '');
  const [typeFilter, setTypeFilter] = useState<ServiceCaseType | 'all'>('all');
  const [showNewCase, setShowNewCase] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);

  const [newCaseType, setNewCaseType] =
    useState<ServiceCaseType>('Social Program Assistance');
  const [newPriority, setNewPriority] = useState<ServiceCase['priority']>('High');
  const [newSummary, setNewSummary] = useState('');
  const [newSchemeId, setNewSchemeId] = useState('');

  const [operatorNote, setOperatorNote] = useState('');
  const [savingUpdate, setSavingUpdate] = useState(false);

  const filteredCases =
    typeFilter === 'all' ? cases : cases.filter((c) => c.caseType === typeFilter);

  const activeCase =
    cases.find((c) => c.id === selectedCaseId) || filteredCases[0] || null;

  async function handleSubmitNewCase(e: React.FormEvent) {
    e.preventDefault();
    if (!newSummary.trim()) return;
    await onCreateCase({
      caseType: newCaseType,
      priority: newPriority,
      summary: newSummary.trim(),
      relatedSchemeId: newSchemeId || undefined,
      channel: 'CSC Kiosk',
    });
    setNewSummary('');
    setShowNewCase(false);
  }

  async function handleAdvanceStage(c: ServiceCase) {
    const idx = CASE_STAGES.indexOf(c.stage);
    if (idx < 0 || idx >= CASE_STAGES.length - 1) return;
    const nextStage = CASE_STAGES[idx + 1];
    setSavingUpdate(true);
    try {
      await onUpdateCase(c.id, {
        stage: nextStage,
        note: `Case transitioned from "${c.stage}" to "${nextStage}".`,
      });
    } finally {
      setSavingUpdate(false);
    }
  }

  async function handleLogNote(e: React.FormEvent) {
    e.preventDefault();
    if (!activeCase || !operatorNote.trim()) return;
    setSavingUpdate(true);
    try {
      await onUpdateCase(activeCase.id, {
        note: operatorNote.trim(),
      });
      setOperatorNote('');
    } finally {
      setSavingUpdate(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header with CSC Coordinator Profile */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex items-center gap-4">
          <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
            {!avatarFailed ? (
              <img
                src="/src/assets/images/csc_operator_avatar_1796794771535.jpg"
                alt="Meera Sharma, CSC Service Coordinator"
                referrerPolicy="no-referrer"
                onError={() => setAvatarFailed(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-slate-600">
                <UserCheck className="h-5 w-5" />
              </div>
            )}
          </div>
          <div>
            <h1 className="font-display text-xl font-semibold text-slate-900">
              CSC Operator & Citizen Service Case Desk
            </h1>
            <p className="text-xs text-slate-500">
              Meera Sharma · Raichur CSC Kiosk · Escalated AI Queries, Healthcare Requests & SLA Tracking
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowNewCase((p) => !p)}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white whitespace-nowrap hover:bg-blue-800"
        >
          <Plus className="h-4 w-4" />
          Log Assisted Case
        </button>
      </div>

      {/* New Assisted Case Modal/Inline Form */}
      {showNewCase && (
        <form
          onSubmit={handleSubmitNewCase}
          className="rounded-xl border border-slate-200 bg-white p-5"
        >
          <h2 className="font-display text-base font-semibold text-slate-900">
            Log Assisted Citizen Service Case
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Case Type</span>
              <select
                value={newCaseType}
                onChange={(e) => setNewCaseType(e.target.value as ServiceCaseType)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
              >
                <option value="Health Service Request">Health Service Request</option>
                <option value="Social Program Assistance">Social Program Assistance</option>
                <option value="Public Information Inquiry">Public Information Inquiry</option>
                <option value="Service Complaint">Service Complaint</option>
                <option value="Feedback Handling">Feedback Handling</option>
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-700">Priority & SLA</span>
              <select
                value={newPriority}
                onChange={(e) =>
                  setNewPriority(e.target.value as ServiceCase['priority'])
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
              >
                <option value="Urgent">Urgent (6h SLA)</option>
                <option value="High">High (24h SLA)</option>
                <option value="Standard">Standard (48h SLA)</option>
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-700">Linked Scheme (Optional)</span>
              <select
                value={newSchemeId}
                onChange={(e) => setNewSchemeId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
              >
                <option value="">General Inquiry</option>
                {schemes.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="block sm:col-span-3">
              <span className="text-xs font-medium text-slate-700">
                Citizen Issue / Request Summary
              </span>
              <textarea
                rows={2}
                required
                value={newSummary}
                onChange={(e) => setNewSummary(e.target.value)}
                placeholder="Describe the citizen's document gap, portal blocker, or healthcare authorization request..."
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
              />
            </label>
          </div>

          <div className="mt-4 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowNewCase(false)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800"
            >
              Create Case
            </button>
          </div>
        </form>
      )}

      {/* Case Type Filter */}
      <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-200/60 p-1">
        {(
          [
            'all',
            'Health Service Request',
            'Social Program Assistance',
            'Public Information Inquiry',
            'Service Complaint',
            'Feedback Handling',
          ] as const
        ).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTypeFilter(t)}
            className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
              typeFilter === t
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {t === 'all' ? 'All Cases' : t}
          </button>
        ))}
      </div>

      {/* Main Split: Queue Table + Case Lifecycle Inspector */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white lg:col-span-6">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-4 py-3 font-medium">Case ID</th>
                  <th className="px-4 py-3 font-medium">Citizen & Type</th>
                  <th className="px-4 py-3 font-medium">Stage</th>
                  <th className="px-4 py-3 text-right font-medium">SLA</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredCases.map((c) => {
                  const isSelected = activeCase?.id === c.id;
                  const remaining = Math.max(0, c.slaTargetHours - c.slaElapsedHours);
                  return (
                    <tr
                      key={c.id}
                      onClick={() => setSelectedCaseId(c.id)}
                      className={`cursor-pointer transition-colors ${
                        isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="px-4 py-3 font-mono tabular-nums text-slate-900">
                        {c.id}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-900">
                          {c.citizenName} · {c.district}
                        </p>
                        <p className="text-slate-500">
                          {c.caseType} ·{' '}
                          <span
                            className={
                              c.priority === 'Urgent'
                                ? 'font-semibold text-red-700'
                                : c.priority === 'High'
                                ? 'font-medium text-amber-700'
                                : 'text-slate-600'
                            }
                          >
                            {c.priority}
                          </span>
                        </p>
                      </td>
                      <td className="px-4 py-3 text-slate-700">{c.stage}</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700">
                        {remaining}h / {c.slaTargetHours}h
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Case Lifecycle Inspector */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-6">
          {!activeCase ? (
            <p className="text-sm text-slate-500">Select a service case to inspect.</p>
          ) : (
            <div className="space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4">
                <div>
                  <p className="font-mono text-xs tabular-nums text-slate-500">
                    {activeCase.id} · {activeCase.caseType} · {activeCase.sentiment}
                  </p>
                  <h2 className="mt-1 font-display text-lg font-semibold text-slate-900">
                    {activeCase.citizenName} ({activeCase.district})
                  </h2>
                  <p className="mt-1 text-sm text-slate-600">{activeCase.summary}</p>
                </div>

                <div className="flex items-center gap-1.5 text-xs font-medium text-slate-700">
                  <Clock className="h-3.5 w-3.5 text-blue-700" />
                  <span className="font-mono tabular-nums">
                    SLA {activeCase.slaElapsedHours}h / {activeCase.slaTargetHours}h
                  </span>
                </div>
              </div>

              {/* 5-Stage Pega-Aligned Lifecycle Stepper */}
              <div>
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-slate-900">
                    Resolution Lifecycle Stage
                  </p>
                  {activeCase.stage !== 'Satisfaction Verification' && (
                    <button
                      type="button"
                      disabled={savingUpdate}
                      onClick={() => handleAdvanceStage(activeCase)}
                      className="rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
                    >
                      Advance Stage
                    </button>
                  )}
                </div>

                <div className="mt-3 grid grid-cols-1 gap-1.5 sm:grid-cols-5">
                  {CASE_STAGES.map((stage, idx) => {
                    const currentIdx = CASE_STAGES.indexOf(activeCase.stage);
                    const done = idx < currentIdx;
                    const current = idx === currentIdx;
                    return (
                      <button
                        key={stage}
                        type="button"
                        onClick={() => onUpdateCase(activeCase.id, { stage })}
                        className={`rounded-lg border px-2.5 py-2 text-left text-[11px] leading-tight transition-colors ${
                          current
                            ? 'border-blue-700 bg-blue-50 font-semibold text-blue-900'
                            : done
                            ? 'border-emerald-200 bg-emerald-50/70 text-emerald-800'
                            : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'
                        }`}
                      >
                        <span className="font-mono tabular-nums">0{idx + 1}.</span> {stage}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Specialist Assignment */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-medium text-slate-700">
                    Assigned Specialist
                  </span>
                  <select
                    value={activeCase.assignedSpecialist}
                    onChange={(e) =>
                      onUpdateCase(activeCase.id, {
                        assignedSpecialist: e.target.value,
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-700 focus:outline-none"
                  >
                    {SPECIALISTS.map((sp) => (
                      <option key={sp} value={sp}>
                        {sp}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-slate-700">
                    Priority Level
                  </span>
                  <select
                    value={activeCase.priority}
                    onChange={(e) =>
                      onUpdateCase(activeCase.id, {
                        priority: e.target.value as ServiceCase['priority'],
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-700 focus:outline-none"
                  >
                    <option value="Urgent">Urgent</option>
                    <option value="High">High</option>
                    <option value="Standard">Standard</option>
                  </select>
                </label>
              </div>

              {/* Satisfaction Verification Rating if on final stage */}
              {activeCase.stage === 'Satisfaction Verification' && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50/60 px-4 py-3 text-xs">
                  <span className="flex items-center gap-1.5 font-medium text-emerald-900">
                    <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                    Citizen Satisfaction Verification
                  </span>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() =>
                          onUpdateCase(activeCase.id, { satisfactionRating: star })
                        }
                        className={`rounded px-2 py-1 font-mono tabular-nums ${
                          (activeCase.satisfactionRating ?? 0) >= star
                            ? 'bg-emerald-700 text-white'
                            : 'border border-emerald-200 bg-white text-emerald-800'
                        }`}
                      >
                        {star}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Interaction History */}
              <div>
                <p className="text-xs font-semibold text-slate-900">
                  Unified Interaction History ({activeCase.interactionHistory.length})
                </p>
                <div className="mt-2 max-h-48 space-y-2 overflow-y-auto">
                  {activeCase.interactionHistory.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-xs"
                    >
                      <div className="flex items-center justify-between text-slate-500">
                        <span className="font-medium text-slate-900">
                          {item.actor} · {item.channel}
                        </span>
                        <span className="font-mono tabular-nums">
                          {item.timestamp.slice(0, 16).replace('T', ' ')}
                        </span>
                      </div>
                      <p className="mt-1 text-slate-700">{item.note}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Log Interaction Note */}
              <form onSubmit={handleLogNote} className="flex items-center gap-2">
                <input
                  type="text"
                  value={operatorNote}
                  onChange={(e) => setOperatorNote(e.target.value)}
                  placeholder="Add CSC operator action note or resolution update..."
                  className="h-10 flex-1 rounded-lg border border-slate-300 px-3 text-xs text-slate-900 focus:border-blue-700 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={savingUpdate || !operatorNote.trim()}
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 text-xs font-medium text-slate-800 whitespace-nowrap hover:bg-slate-50 disabled:opacity-50"
                >
                  <MessageSquarePlus className="h-3.5 w-3.5" />
                  Add Note
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
