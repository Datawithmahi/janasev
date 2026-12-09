import React, { useEffect, useState } from 'react';
import { ShieldCheck, X } from 'lucide-react';
import type { CitizenProfile } from '../types/janaseva';

interface CitizenProfileDrawerProps {
  open: boolean;
  profile: CitizenProfile;
  onClose: () => void;
  onSave: (updates: Partial<CitizenProfile>) => Promise<void>;
  onToggleConsent: (granted: boolean) => Promise<void>;
}

const KARNATAKA_DISTRICTS = [
  'Raichur',
  'Bengaluru Urban',
  'Ballari',
  'Belagavi',
  'Kalaburagi',
  'Mysuru',
  'Dharwad',
  'Koppal',
  'Mandya',
  'Tumakuru',
  'Udupi',
  'Shivamogga',
];

export const CitizenProfileDrawer: React.FC<CitizenProfileDrawerProps> = ({
  open,
  profile,
  onClose,
  onSave,
  onToggleConsent,
}) => {
  const [form, setForm] = useState<CitizenProfile>(profile);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm(profile);
  }, [profile]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave({
        name: form.name,
        state: form.state,
        district: form.district,
        age: form.age,
        gender: form.gender,
        occupation: form.occupation,
        annualIncome: form.annualIncome,
        landholdingAcres: form.landholdingAcres,
        socialCategory: form.socialCategory,
        educationLevel: form.educationLevel,
        disabilityStatus: form.disabilityStatus,
        isBplOrRationCardHolder: form.isBplOrRationCardHolder,
        isIncomeTaxPayer: form.isIncomeTaxPayer,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/35 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="Citizen Profile and Consent"
    >
      <div className="flex h-full w-full max-w-lg flex-col border-l border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Citizen Profile & Consent
            </h2>
            <p className="text-xs text-slate-500">
              Used strictly for deterministic eligibility evaluation
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-blue-700"
            aria-label="Close profile drawer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
          {/* Consent Section */}
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" />
                <div>
                  <p className="text-sm font-medium text-slate-900">
                    DPDP Consent for Profile Matching
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600">
                    Allow Janaseva AI to save attributes extracted from your queries for rule matching.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onToggleConsent(!profile.consentGranted)}
                className={`shrink-0 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                  profile.consentGranted
                    ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                    : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                {profile.consentGranted ? 'Consent Active' : 'Grant Consent'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Citizen Name</span>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-700">District (Karnataka)</span>
              <select
                value={form.district}
                onChange={(e) => setForm({ ...form, district: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
              >
                {KARNATAKA_DISTRICTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-700">Age (Years)</span>
              <input
                type="number"
                min={0}
                max={115}
                value={form.age ?? ''}
                onChange={(e) =>
                  setForm({
                    ...form,
                    age: e.target.value ? Number(e.target.value) : null,
                  })
                }
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-blue-700 focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-700">Gender</span>
              <select
                value={form.gender ?? ''}
                onChange={(e) =>
                  setForm({
                    ...form,
                    gender: (e.target.value || null) as CitizenProfile['gender'],
                  })
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
              >
                <option value="">Not specified</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-700">Primary Occupation</span>
              <select
                value={form.occupation ?? ''}
                onChange={(e) =>
                  setForm({
                    ...form,
                    occupation: (e.target.value || null) as CitizenProfile['occupation'],
                  })
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
              >
                <option value="">Not specified</option>
                <option value="farmer">Farmer</option>
                <option value="student">Student</option>
                <option value="unemployed_graduate">Unemployed Graduate / Diploma</option>
                <option value="homemaker">Homemaker</option>
                <option value="senior_retired">Senior Citizen / Retired</option>
                <option value="daily_wage">Daily Wage Worker</option>
                <option value="self_employed">Self Employed</option>
                <option value="salaried">Salaried</option>
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-700">Annual Household Income (₹)</span>
              <input
                type="number"
                min={0}
                step={1000}
                value={form.annualIncome ?? ''}
                onChange={(e) =>
                  setForm({
                    ...form,
                    annualIncome: e.target.value !== '' ? Number(e.target.value) : null,
                  })
                }
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-blue-700 focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-700">Landholding (Acres)</span>
              <input
                type="number"
                min={0}
                step={0.1}
                value={form.landholdingAcres ?? ''}
                onChange={(e) =>
                  setForm({
                    ...form,
                    landholdingAcres: e.target.value !== '' ? Number(e.target.value) : null,
                  })
                }
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-blue-700 focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-700">Social Category</span>
              <select
                value={form.socialCategory ?? ''}
                onChange={(e) =>
                  setForm({
                    ...form,
                    socialCategory: (e.target.value || null) as CitizenProfile['socialCategory'],
                  })
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
              >
                <option value="">Not specified</option>
                <option value="General">General</option>
                <option value="OBC">OBC</option>
                <option value="SC">SC</option>
                <option value="ST">ST</option>
                <option value="Minority">Minority</option>
                <option value="EWS">EWS</option>
              </select>
            </label>

            <label className="block sm:col-span-2">
              <span className="text-xs font-medium text-slate-700">Education Level</span>
              <select
                value={form.educationLevel ?? ''}
                onChange={(e) =>
                  setForm({
                    ...form,
                    educationLevel: (e.target.value || null) as CitizenProfile['educationLevel'],
                  })
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
              >
                <option value="">Not specified</option>
                <option value="primary">Primary</option>
                <option value="secondary">Secondary (SSLC)</option>
                <option value="pre_university">Pre-University (PUC)</option>
                <option value="diploma">Diploma / ITI</option>
                <option value="undergraduate">Undergraduate Degree</option>
                <option value="postgraduate">Postgraduate</option>
              </select>
            </label>
          </div>

          <div className="space-y-3 border-t border-slate-200 pt-4">
            <label className="flex cursor-pointer items-center justify-between text-sm text-slate-700">
              <span>Holds valid Karnataka Ration Card (BPL / APL / Antyodaya)</span>
              <input
                type="checkbox"
                checked={Boolean(form.isBplOrRationCardHolder)}
                onChange={(e) =>
                  setForm({ ...form, isBplOrRationCardHolder: e.target.checked })
                }
                className="h-4 w-4 rounded border-slate-300 text-blue-700"
              />
            </label>
            <label className="flex cursor-pointer items-center justify-between text-sm text-slate-700">
              <span>Income Tax or GST Payer (Self / Spouse)</span>
              <input
                type="checkbox"
                checked={Boolean(form.isIncomeTaxPayer)}
                onChange={(e) =>
                  setForm({ ...form, isIncomeTaxPayer: e.target.checked })
                }
                className="h-4 w-4 rounded border-slate-300 text-blue-700"
              />
            </label>
            <label className="flex cursor-pointer items-center justify-between text-sm text-slate-700">
              <span>Person with Benchmark Disability (PwD)</span>
              <input
                type="checkbox"
                checked={Boolean(form.disabilityStatus)}
                onChange={(e) =>
                  setForm({ ...form, disabilityStatus: e.target.checked })
                }
                className="h-4 w-4 rounded border-slate-300 text-blue-700"
              />
            </label>
          </div>
        </form>

        <div className="flex items-center justify-end gap-3 border-t border-slate-200 bg-slate-50 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 whitespace-nowrap hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSubmit}
            className="rounded-lg bg-blue-700 px-5 py-2 text-sm font-medium text-white whitespace-nowrap hover:bg-blue-800 disabled:opacity-60"
          >
            {saving ? 'Updating...' : 'Save & Re-evaluate'}
          </button>
        </div>
      </div>
    </div>
  );
};
