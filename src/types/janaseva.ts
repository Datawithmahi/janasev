export type LanguageCode = 'en' | 'kn' | 'hi' | 'te';

export type UserRole =
  | 'citizen'
  | 'csc_operator'
  | 'scheme_verifier'
  | 'department_admin';

export type SchemeDomain =
  | 'agriculture'
  | 'education'
  | 'healthcare'
  | 'women_child'
  | 'social_security'
  | 'housing_employment';

export type SchemeVerificationStatus = 'verified' | 'needs_review' | 'outdated';

export type EligibilityStatus =
  | 'POTENTIALLY_ELIGIBLE'
  | 'NOT_ELIGIBLE_BASED_ON_AVAILABLE_RULES'
  | 'NEEDS_MORE_INFORMATION';

export type RuleOperator =
  | 'equals'
  | 'not_equals'
  | 'in'
  | 'less_than'
  | 'less_than_or_equal'
  | 'greater_than'
  | 'greater_than_or_equal'
  | 'boolean_is';

export interface EligibilityRule {
  id: string;
  field: keyof CitizenAttributes;
  label: string;
  operator: RuleOperator;
  value: string | number | boolean | string[];
  clauseReference: string;
}

export interface SchemeDocumentChunk {
  chunkId: string;
  sectionTitle: string;
  content: string;
  clauseReference: string;
  sourceUrl: string;
}

export interface GovernmentScheme {
  id: string;
  code: string;
  name: string;
  localizedNames: Record<LanguageCode, string>;
  department: string;
  level: 'Central' | 'State (Karnataka)';
  domain: SchemeDomain;
  benefitSummary: string;
  localizedBenefitSummaries: Record<LanguageCode, string>;
  officialUrl: string;
  applicationChannel: string;
  status: SchemeVerificationStatus;
  ruleVersion: number;
  lastVerifiedAt: string;
  freshnessNote: string;
  requiredDocuments: string[];
  rules: EligibilityRule[];
  chunks: SchemeDocumentChunk[];
  campaignId?: string;
}

export interface CitizenAttributes {
  state: string;
  district: string;
  age: number | null;
  gender: 'male' | 'female' | 'other' | null;
  occupation:
    | 'farmer'
    | 'student'
    | 'unemployed_graduate'
    | 'homemaker'
    | 'daily_wage'
    | 'senior_retired'
    | 'salaried'
    | 'self_employed'
    | null;
  annualIncome: number | null;
  landholdingAcres: number | null;
  socialCategory: 'General' | 'OBC' | 'SC' | 'ST' | 'Minority' | 'EWS' | null;
  educationLevel:
    | 'primary'
    | 'secondary'
    | 'pre_university'
    | 'diploma'
    | 'undergraduate'
    | 'postgraduate'
    | null;
  disabilityStatus: boolean | null;
  isBplOrRationCardHolder: boolean | null;
  isIncomeTaxPayer: boolean | null;
}

export interface CitizenProfile extends CitizenAttributes {
  id: string;
  name: string;
  preferredLanguage: LanguageCode;
  consentGranted: boolean;
  consentTimestamp: string | null;
  updatedAt: string;
}

export interface FamilyMember extends CitizenAttributes {
  id: string;
  name: string;
  relation: 'Self' | 'Spouse' | 'Child' | 'Parent' | 'Grandparent';
}

export interface RuleCheckDetail {
  ruleId: string;
  field: keyof CitizenAttributes;
  label: string;
  clauseReference: string;
  outcome: 'passed' | 'failed' | 'missing';
  actualValue?: string | number | boolean | null;
  expectedDescription: string;
}

export interface RetrievedEvidence {
  chunkId: string;
  schemeId: string;
  schemeName: string;
  sectionTitle: string;
  content: string;
  clauseReference: string;
  sourceUrl: string;
  relevanceScore: number;
}

export interface EligibilityEvaluation {
  schemeId: string;
  schemeName: string;
  localizedName: string;
  domain: SchemeDomain;
  level: 'Central' | 'State (Karnataka)';
  officialUrl: string;
  verificationStatus: SchemeVerificationStatus;
  status: EligibilityStatus;
  ruleVersion: number;
  passedRules: RuleCheckDetail[];
  failedRules: RuleCheckDetail[];
  missingFields: RuleCheckDetail[];
  requiredDocuments: string[];
  benefitSummary: string;
  cautionNote?: string;
}

export interface FamilyMemberEvaluation {
  member: FamilyMember;
  potentiallyEligible: EligibilityEvaluation[];
  needsInfo: EligibilityEvaluation[];
  notEligibleCount: number;
}

export interface FamilyBenefitReport {
  evaluatedAt: string;
  totalUniqueSchemesMatched: number;
  memberReports: FamilyMemberEvaluation[];
  combinabilityCautions: string[];
}

export interface PipelineTrace {
  detectedLanguage: LanguageCode;
  detectedLanguageLabel: string;
  intent: string;
  extractedEntities: Partial<CitizenAttributes>;
  retrievedChunks: RetrievedEvidence[];
  eligibilityEvaluations: EligibilityEvaluation[];
  abstained: boolean;
  abstentionReason: string | null;
  escalationRecommended: boolean;
  responseTimeMs: number;
  evaluatedAt: string;
}

export interface ChatAssistantResponse {
  replyText: string;
  detectedLanguage: LanguageCode;
  trace: PipelineTrace;
  updatedProfile: CitizenProfile;
  followUpQuestions: string[];
}

export type ServiceCaseType =
  | 'Health Service Request'
  | 'Social Program Assistance'
  | 'Public Information Inquiry'
  | 'Service Complaint'
  | 'Feedback Handling';

export type ServiceCaseStage =
  | 'Initial Categorization'
  | 'Priority Assessment'
  | 'Expert Assignment'
  | 'Resolution Delivery'
  | 'Satisfaction Verification';

export interface CaseInteractionEntry {
  id: string;
  timestamp: string;
  actor: string;
  role: UserRole | 'system';
  channel: 'Voice' | 'Web Chat' | 'CSC Kiosk' | 'Officer Review';
  note: string;
}

export interface ServiceCase {
  id: string;
  caseType: ServiceCaseType;
  stage: ServiceCaseStage;
  priority: 'Urgent' | 'High' | 'Standard';
  slaTargetHours: number;
  slaElapsedHours: number;
  citizenName: string;
  district: string;
  language: LanguageCode;
  assignedSpecialist: string;
  assignedDepartment: string;
  summary: string;
  sentiment: 'Distressed' | 'Concerned' | 'Neutral' | 'Positive';
  relatedSchemeId?: string;
  satisfactionRating?: number;
  interactionHistory: CaseInteractionEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface PublicCampaign {
  id: string;
  title: string;
  department: string;
  domain: SchemeDomain;
  targetAudience: string;
  districtFocus: string;
  activeUntil: string;
  linkedSchemeIds: string[];
  status: 'Active' | 'Scheduled';
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actorRole: UserRole | 'system';
  actorName: string;
  action: string;
  targetId: string;
  details: string;
}
