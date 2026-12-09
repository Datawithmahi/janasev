import fs from 'fs';
import path from 'path';
import type {
  AuditLogEntry,
  CitizenProfile,
  FamilyMember,
  GovernmentScheme,
  PublicCampaign,
  ServiceCase,
} from '../src/types/janaseva.ts';
import {
  DEFAULT_CITIZEN_PROFILE,
  DEFAULT_FAMILY_MEMBERS,
  SEED_AUDIT_LOGS,
  SEED_CAMPAIGNS,
  SEED_CASES,
  SEED_SCHEMES,
} from './schemesData.ts';

export interface JanasevaStoreData {
  profile: CitizenProfile;
  familyMembers: FamilyMember[];
  schemes: GovernmentScheme[];
  cases: ServiceCase[];
  campaigns: PublicCampaign[];
  savedSchemeIds: string[];
  auditLogs: AuditLogEntry[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'janaseva-store.json');

function createInitialStore(): JanasevaStoreData {
  return {
    profile: structuredClone(DEFAULT_CITIZEN_PROFILE),
    familyMembers: structuredClone(DEFAULT_FAMILY_MEMBERS),
    schemes: structuredClone(SEED_SCHEMES),
    cases: structuredClone(SEED_CASES),
    campaigns: structuredClone(SEED_CAMPAIGNS),
    savedSchemeIds: ['sch-pm-kisan', 'sch-raitha-vidya', 'sch-ayushman-ark'],
    auditLogs: structuredClone(SEED_AUDIT_LOGS),
  };
}

let cachedStore: JanasevaStoreData | null = null;

export function getStore(): JanasevaStoreData {
  if (cachedStore) return cachedStore;

  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf-8');
      const parsed = JSON.parse(raw) as JanasevaStoreData;
      if (parsed && Array.isArray(parsed.schemes) && parsed.profile) {
        cachedStore = parsed;
        return cachedStore;
      }
    }
  } catch (err) {
    console.warn('Could not read persisted store, initializing seed state:', err);
  }

  cachedStore = createInitialStore();
  saveStore(cachedStore);
  return cachedStore;
}

export function saveStore(data: JanasevaStoreData): void {
  cachedStore = data;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmpPath = `${STORE_PATH}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf-8');
    fs.renameSync(tmpPath, STORE_PATH);
  } catch (err) {
    console.error('Failed to persist store:', err);
  }
}

export function appendAuditLog(
  entry: Omit<AuditLogEntry, 'id' | 'timestamp'>
): AuditLogEntry {
  const store = getStore();
  const fullEntry: AuditLogEntry = {
    id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    ...entry,
  };
  store.auditLogs = [fullEntry, ...store.auditLogs].slice(0, 150);
  saveStore(store);
  return fullEntry;
}
