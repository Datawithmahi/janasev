import type {
  CitizenAttributes,
  EligibilityEvaluation,
  EligibilityRule,
  FamilyBenefitReport,
  FamilyMember,
  GovernmentScheme,
  RetrievedEvidence,
  RuleCheckDetail,
} from '../src/types/janaseva.ts';

function formatExpectedDescription(rule: EligibilityRule): string {
  switch (rule.operator) {
    case 'equals':
      return `Equals "${String(rule.value)}"`;
    case 'not_equals':
      return `Does not equal "${String(rule.value)}"`;
    case 'in':
      return `One of: ${Array.isArray(rule.value) ? rule.value.join(', ') : String(rule.value)}`;
    case 'less_than':
      return `< ${String(rule.value)}`;
    case 'less_than_or_equal':
      return `≤ ${String(rule.value)}`;
    case 'greater_than':
      return `> ${String(rule.value)}`;
    case 'greater_than_or_equal':
      return `≥ ${String(rule.value)}`;
    case 'boolean_is':
      return rule.value === true ? 'Must be Yes' : 'Must be No';
  }
}

function evaluateSingleRule(
  attributes: CitizenAttributes,
  rule: EligibilityRule
): RuleCheckDetail {
  const actual = attributes[rule.field];
  const expectedDescription = formatExpectedDescription(rule);

  if (actual === undefined || actual === null || actual === '') {
    return {
      ruleId: rule.id,
      field: rule.field,
      label: rule.label,
      clauseReference: rule.clauseReference,
      outcome: 'missing',
      actualValue: null,
      expectedDescription,
    };
  }

  let valid = false;
  switch (rule.operator) {
    case 'equals':
      valid = String(actual).toLowerCase() === String(rule.value).toLowerCase();
      break;
    case 'not_equals':
      valid = String(actual).toLowerCase() !== String(rule.value).toLowerCase();
      break;
    case 'in':
      valid = Array.isArray(rule.value)
        ? rule.value.map((v) => v.toLowerCase()).includes(String(actual).toLowerCase())
        : false;
      break;
    case 'less_than':
      valid = Number(actual) < Number(rule.value);
      break;
    case 'less_than_or_equal':
      valid = Number(actual) <= Number(rule.value);
      break;
    case 'greater_than':
      valid = Number(actual) > Number(rule.value);
      break;
    case 'greater_than_or_equal':
      valid = Number(actual) >= Number(rule.value);
      break;
    case 'boolean_is':
      valid = Boolean(actual) === Boolean(rule.value);
      break;
  }

  return {
    ruleId: rule.id,
    field: rule.field,
    label: rule.label,
    clauseReference: rule.clauseReference,
    outcome: valid ? 'passed' : 'failed',
    actualValue: actual,
    expectedDescription,
  };
}

export function evaluateSchemeEligibility(
  attributes: CitizenAttributes,
  scheme: GovernmentScheme,
  language: 'en' | 'kn' | 'hi' | 'te' = 'en'
): EligibilityEvaluation {
  const passedRules: RuleCheckDetail[] = [];
  const failedRules: RuleCheckDetail[] = [];
  const missingFields: RuleCheckDetail[] = [];

  for (const rule of scheme.rules) {
    const check = evaluateSingleRule(attributes, rule);
    if (check.outcome === 'passed') {
      passedRules.push(check);
    } else if (check.outcome === 'failed') {
      failedRules.push(check);
    } else {
      missingFields.push(check);
    }
  }

  let status: EligibilityEvaluation['status'];
  let cautionNote: string | undefined;

  if (failedRules.length > 0) {
    status = 'NOT_ELIGIBLE_BASED_ON_AVAILABLE_RULES';
  } else if (scheme.status !== 'verified') {
    // Safety Rule (Section 7.3 & 13.3): Outdated or needs_review scheme data cannot be issued as an unqualified recommendation.
    status = 'NEEDS_MORE_INFORMATION';
    cautionNote =
      'Scheme record is currently flagged for human verifier review; preliminary rules passed but official verification is pending.';
  } else if (missingFields.length > 0) {
    status = 'NEEDS_MORE_INFORMATION';
  } else {
    status = 'POTENTIALLY_ELIGIBLE';
  }

  return {
    schemeId: scheme.id,
    schemeName: scheme.name,
    localizedName: scheme.localizedNames[language] || scheme.name,
    domain: scheme.domain,
    level: scheme.level,
    officialUrl: scheme.officialUrl,
    verificationStatus: scheme.status,
    status,
    ruleVersion: scheme.ruleVersion,
    passedRules,
    failedRules,
    missingFields,
    requiredDocuments: scheme.requiredDocuments,
    benefitSummary: scheme.localizedBenefitSummaries[language] || scheme.benefitSummary,
    cautionNote,
  };
}

export function cosineSimilarity(a: number[], b: number[]): number {
  if (!a.length || a.length !== b.length) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 ? 0 : dot / denom;
}

const DOMAIN_KEYWORDS: Record<string, string[]> = {
  agriculture: [
    'farmer', 'farming', 'crop', 'land', 'acre', 'kisan', 'pm-kisan', 'pmfby', 'insurance', 'loan', 'credit', 'irrigation', 'pond',
    'ರೈತ', 'ಕೃಷಿ', 'ಬೆಳೆ', 'ವಿಮೆ', 'ಸಾಲ', 'ಭೂಮಿ',
    'किसान', 'खेती', 'फसल', 'बीमा', 'ऋण',
    'రైతు', 'వ్యవసాయం', 'పంట', 'బీమా', 'రుణం',
  ],
  education: [
    'student', 'scholarship', 'college', 'degree', 'diploma', 'puc', 'ssp', 'vidya', 'school', 'fee', 'tuition',
    'ವಿದ್ಯಾರ್ಥಿ', 'ವಿದ್ಯಾರ್ಥಿವೇತನ', 'ಕಾಲೇಜು', 'ಪದವಿ', 'ಶಾಲೆ',
    'छात्र', 'छात्रवृत्ति', 'कॉलेज', 'पढ़ाई', 'फीस',
    'విద్యార్థి', 'స్కాలర్‌షిప్', 'కళాశాల', 'చదువు',
  ],
  women_child: [
    'woman', 'women', 'mother', 'wife', 'gruha lakshmi', 'lakshmi', 'household', 'ration',
    'ಮಹಿಳೆ', 'ಗೃಹ ಲಕ್ಷ್ಮಿ', 'ಹೆಂಗಸರು', 'ಪಡಿತರ',
    'महिला', 'गृह लक्ष्मी', 'राशन',
    'మహిళ', 'గృహ లక్ష్మి', 'రేషన్',
  ],
  healthcare: [
    'health', 'hospital', 'medical', 'treatment', 'ayushman', 'arogya', 'surgery', 'doctor', 'card',
    'ಆರೋಗ್ಯ', 'ಆಸ್ಪತ್ರೆ', 'ಚಿಕಿತ್ಸೆ', 'ಆಯುಷ್ಮಾನ್',
    'स्वास्थ्य', 'अस्पताल', 'इलाज', 'आयुष्मान',
    'ఆరోగ్యం', 'ఆసుపత్రి', 'చికిత్స', 'ఆయుష్మాన్',
  ],
  social_security: [
    'senior', 'pension', 'old', 'elderly', 'sandhya', 'electricity', 'power', 'jyothi', 'gruha jyothi', 'bill',
    'ಹಿರಿಯ', 'ಪಿಂಚಣಿ', 'ಸಂಧ್ಯಾ', 'ವಿದ್ಯುತ್', 'ಗೃಹ ಜ್ಯೋತಿ',
    'वरिष्ठ', 'पेंशन', 'बुजुर्ग', 'बिजली', 'गृह ज्योति',
    'వృద్ధాప్య', 'పెన్షన్', 'విద్యుత్', 'గృహ జ్యోతి',
  ],
  housing_employment: [
    'unemployed', 'job', 'graduate', 'yuva', 'nidhi', 'youth', 'diploma', 'skill',
    'ನಿರುದ್ಯೋಗಿ', 'ಯುವ ನಿಧಿ', 'ಪದವೀಧರ', 'ಉದ್ಯೋಗ',
    'बेरोजगार', 'युवा निधि', 'नौकरी', 'स्नातक',
    'నిరుద్యోగి', 'యువ నిధి', 'ఉద్యోగం',
  ],
};

export function retrieveRelevantChunks(
  query: string,
  profile: CitizenAttributes,
  schemes: GovernmentScheme[],
  chunkEmbeddings?: Map<string, number[]>,
  queryEmbedding?: number[],
  topK = 5
): RetrievedEvidence[] {
  const normalizedQuery = query.toLowerCase();
  const tokens = normalizedQuery
    .split(/[\s,?.!।]+/)
    .filter((t) => t.length >= 2);

  const scored: RetrievedEvidence[] = [];

  for (const scheme of schemes) {
    const domainKw = DOMAIN_KEYWORDS[scheme.domain] || [];
    let domainBoost = 0;
    for (const kw of domainKw) {
      if (normalizedQuery.includes(kw)) {
        domainBoost += 0.16;
      }
    }

    // Profile-aware alignment boost
    let profileBoost = 0;
    if (profile.occupation === 'farmer' && scheme.domain === 'agriculture') profileBoost += 0.2;
    if (profile.occupation === 'student' && scheme.domain === 'education') profileBoost += 0.2;
    if (profile.gender === 'female' && scheme.domain === 'women_child') profileBoost += 0.18;
    if ((profile.age ?? 0) >= 60 && scheme.domain === 'social_security') profileBoost += 0.18;
    if (profile.occupation === 'unemployed_graduate' && scheme.domain === 'housing_employment') {
      profileBoost += 0.2;
    }

    for (const chunk of scheme.chunks) {
      const searchable = `${scheme.name} ${Object.values(scheme.localizedNames).join(' ')} ${scheme.department} ${chunk.sectionTitle} ${chunk.content}`.toLowerCase();

      let lexicalScore = 0;
      for (const token of tokens) {
        if (searchable.includes(token)) {
          lexicalScore += 0.12;
        }
      }

      let semanticScore = 0;
      if (queryEmbedding && chunkEmbeddings) {
        const vec = chunkEmbeddings.get(chunk.chunkId);
        if (vec) {
          semanticScore = Math.max(0, cosineSimilarity(queryEmbedding, vec));
        }
      }

      const combined = Math.min(
        0.99,
        Number((semanticScore * 0.55 + Math.min(0.65, lexicalScore) + Math.min(0.35, domainBoost) + profileBoost).toFixed(3))
      );

      if (combined > 0.12) {
        scored.push({
          chunkId: chunk.chunkId,
          schemeId: scheme.id,
          schemeName: scheme.name,
          sectionTitle: chunk.sectionTitle,
          content: chunk.content,
          clauseReference: chunk.clauseReference,
          sourceUrl: chunk.sourceUrl,
          relevanceScore: combined,
        });
      }
    }
  }

  return scored.sort((a, b) => b.relevanceScore - a.relevanceScore).slice(0, topK);
}

export function evaluateFamilyBenefits(
  members: FamilyMember[],
  schemes: GovernmentScheme[],
  language: 'en' | 'kn' | 'hi' | 'te' = 'en'
): FamilyBenefitReport {
  const uniqueMatchedIds = new Set<string>();
  let pensionEligibleCount = 0;
  let scholarshipEligibleCount = 0;

  const memberReports = members.map((member) => {
    const evals = schemes.map((s) => evaluateSchemeEligibility(member, s, language));
    const potentiallyEligible = evals.filter((e) => e.status === 'POTENTIALLY_ELIGIBLE');
    const needsInfo = evals.filter((e) => e.status === 'NEEDS_MORE_INFORMATION');
    const notEligibleCount = evals.filter(
      (e) => e.status === 'NOT_ELIGIBLE_BASED_ON_AVAILABLE_RULES'
    ).length;

    for (const item of potentiallyEligible) {
      uniqueMatchedIds.add(item.schemeId);
      if (item.domain === 'social_security') pensionEligibleCount++;
      if (item.domain === 'education') scholarshipEligibleCount++;
    }

    return {
      member,
      potentiallyEligible,
      needsInfo,
      notEligibleCount,
    };
  });

  const combinabilityCautions: string[] = [
    'Preliminary rule evaluation only. Final eligibility and benefit sanction rest with the respective Government Department.',
    'Household-level schemes (e.g., PM-KISAN, Gruha Jyothi, AB-ArK) apply once per eligible ration card or landholding family unit—not per individual member.',
  ];

  if (pensionEligibleCount > 0) {
    combinabilityCautions.push(
      'Social security pensions (e.g., Sandhya Suraksha) generally cannot be combined with other state or central old-age/widow pensions.'
    );
  }
  if (scholarshipEligibleCount > 1) {
    combinabilityCautions.push(
      'Students qualifying for multiple scholarships (e.g., Raitha Vidya Nidhi and SSP Post-Matric) must verify scheme-specific non-duplication clauses on the Karnataka SSP portal.'
    );
  }

  return {
    evaluatedAt: new Date().toISOString(),
    totalUniqueSchemesMatched: uniqueMatchedIds.size,
    memberReports,
    combinabilityCautions,
  };
}
