import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Plus,
  Trash2,
  Users,
} from 'lucide-react';
import type {
  CitizenAttributes,
  FamilyBenefitReport,
  FamilyMember,
} from '../types/janaseva';

interface FamilyBenefitMapProps {
  members: FamilyMember[];
  report: FamilyBenefitReport | null;
  onAddMember: (member: Omit<FamilyMember, 'id'>) => Promise<void>;
  onRemoveMember: (id: string) => Promise<void>;
}

export const FamilyBenefitMap: React.FC<FamilyBenefitMapProps> = ({
  members,
  report,
  onAddMember,
  onRemoveMember,
}) => {
  const [showAddForm, setShowAddForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [name, setName] = useState('');
  const [relation, setRelation] = useState<FamilyMember['relation']>('Child');
  const [age, setAge] = useState<number>(21);
  const [gender, setGender] = useState<CitizenAttributes['gender']>('female');
  const [occupation, setOccupation] =
    useState<CitizenAttributes['occupation']>('unemployed_graduate');
  const [annualIncome, setAnnualIncome] = useState<number>(0);
  const [educationLevel, setEducationLevel] =
    useState<CitizenAttributes['educationLevel']>('undergraduate');

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setSubmitting(true);
    try {
      await onAddMember({
        name: name.trim(),
        relation,
        state: 'Karnataka',
        district: members[0]?.district || 'Raichur',
        age,
        gender,
        occupation,
        annualIncome,
        landholdingAcres: occupation === 'farmer' ? 2 : 0,
        socialCategory: members[0]?.socialCategory || 'OBC',
        educationLevel,
        disabilityStatus: false,
        isBplOrRationCardHolder: true,
        isIncomeTaxPayer: false,
      });
      setName('');
      setShowAddForm(false);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6">
        <div>
          <h1 className="font-display text-2xl font-semibold text-slate-900">
            Family Benefit Intelligence Map
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Evaluate every household member individually against verified central and Karnataka schemes while respecting household non-duplication rules.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddForm((prev) => !prev)}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white whitespace-nowrap hover:bg-blue-800"
        >
          <Plus className="h-4 w-4" />
          Add Family Member
        </button>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs text-slate-500">Household Members Profiled</p>
          <p className="mt-1 font-display text-2xl font-semibold tabular-nums text-slate-900">
            {members.length}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs text-slate-500">Unique Matched Schemes</p>
          <p className="mt-1 font-display text-2xl font-semibold tabular-nums text-emerald-700">
            {report?.totalUniqueSchemesMatched ?? 0}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs text-slate-500">District & Ration Status</p>
          <p className="mt-1 font-display text-lg font-semibold text-slate-900">
            {members[0]?.district || 'Raichur'}, Karnataka
          </p>
        </div>
      </div>

      {/* Add Member Form */}
      {showAddForm && (
        <form
          onSubmit={handleAdd}
          className="rounded-xl border border-slate-200 bg-white p-5"
        >
          <h2 className="font-display text-base font-semibold text-slate-900">
            Add Household Member
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Full Name</span>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Arjun Patil"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-700">Relation</span>
              <select
                value={relation}
                onChange={(e) =>
                  setRelation(e.target.value as FamilyMember['relation'])
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
              >
                <option value="Spouse">Spouse</option>
                <option value="Child">Child</option>
                <option value="Parent">Parent</option>
                <option value="Grandparent">Grandparent</option>
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-700">Age</span>
              <input
                type="number"
                min={0}
                max={110}
                value={age}
                onChange={(e) => setAge(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-blue-700 focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-700">Gender</span>
              <select
                value={gender || 'female'}
                onChange={(e) =>
                  setGender(e.target.value as CitizenAttributes['gender'])
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
              >
                <option value="female">Female</option>
                <option value="male">Male</option>
                <option value="other">Other</option>
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-700">Occupation</span>
              <select
                value={occupation || 'student'}
                onChange={(e) =>
                  setOccupation(e.target.value as CitizenAttributes['occupation'])
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
              >
                <option value="student">Student</option>
                <option value="unemployed_graduate">Unemployed Graduate / Diploma</option>
                <option value="farmer">Farmer</option>
                <option value="homemaker">Homemaker</option>
                <option value="senior_retired">Senior Citizen / Retired</option>
                <option value="daily_wage">Daily Wage Worker</option>
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-700">Education Level</span>
              <select
                value={educationLevel || 'undergraduate'}
                onChange={(e) =>
                  setEducationLevel(
                    e.target.value as CitizenAttributes['educationLevel']
                  )
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
              >
                <option value="primary">Primary</option>
                <option value="secondary">Secondary</option>
                <option value="pre_university">PUC</option>
                <option value="diploma">Diploma</option>
                <option value="undergraduate">Undergraduate</option>
                <option value="postgraduate">Postgraduate</option>
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-700">Personal Annual Income (₹)</span>
              <input
                type="number"
                min={0}
                step={1000}
                value={annualIncome}
                onChange={(e) => setAnnualIncome(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-blue-700 focus:outline-none"
              />
            </label>
          </div>

          <div className="mt-4 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
            >
              {submitting ? 'Evaluating...' : 'Save & Evaluate Member'}
            </button>
          </div>
        </form>
      )}

      {/* Combinability & Stackability Cautions */}
      {report && report.combinabilityCautions.length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <div className="space-y-1 text-xs text-amber-950">
              <p className="font-semibold">
                Benefit Combinability & Household Unit Safeguards
              </p>
              {report.combinabilityCautions.map((c, idx) => (
                <p key={idx}>· {c}</p>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Member Cards */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {report?.memberReports.map(({ member, potentiallyEligible, needsInfo }) => (
          <div
            key={member.id}
            className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5"
          >
            <div>
              <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-3.5">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                    <Users className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-display text-base font-semibold text-slate-900">
                      {member.name}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {member.relation} · Age{' '}
                      <span className="font-mono tabular-nums">{member.age}</span> ·{' '}
                      <span className="capitalize">
                        {member.occupation?.replace('_', ' ')}
                      </span>
                    </p>
                  </div>
                </div>

                {member.relation !== 'Self' && (
                  <button
                    type="button"
                    onClick={() => onRemoveMember(member.id)}
                    aria-label={`Remove ${member.name}`}
                    className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-red-50 hover:text-red-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="mt-4 space-y-2.5">
                <p className="text-xs font-semibold text-slate-900">
                  Potentially Eligible Schemes ({potentiallyEligible.length})
                </p>

                {potentiallyEligible.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    No schemes fully matched this member&apos;s current attributes.
                  </p>
                ) : (
                  potentiallyEligible.map((ev) => (
                    <div
                      key={ev.schemeId}
                      className="flex items-start justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50/60 p-3"
                    >
                      <div>
                        <p className="flex items-center gap-1.5 text-sm font-medium text-slate-900">
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-700" />
                          {ev.localizedName}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-600">
                          {ev.benefitSummary}
                        </p>
                      </div>
                      <a
                        href={ev.officialUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="shrink-0 text-blue-700 hover:text-blue-900"
                        aria-label={`Open official portal for ${ev.schemeName}`}
                      >
                        <ArrowUpRight className="h-4 w-4" />
                      </a>
                    </div>
                  ))
                )}

                {needsInfo.length > 0 && (
                  <p className="pt-1 text-xs text-amber-700">
                    {needsInfo.length} additional scheme(s) require missing fields or verifier review.
                  </p>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
