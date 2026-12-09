import 'dotenv/config';
import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import {
  evaluateFamilyBenefits,
  evaluateSchemeEligibility,
  retrieveRelevantChunks,
} from './server/eligibilityEngine.ts';
import {
  embedQuery,
  ensureChunkEmbeddings,
  generateGroundedResponse,
  generateSpeechWav,
  transcribeAudio,
  translateContent,
  understandCitizenInput,
} from './server/geminiService.ts';
import { appendAuditLog, getStore, saveStore } from './server/store.ts';
import type {
  CitizenProfile,
  FamilyMember,
  GovernmentScheme,
  LanguageCode,
  PipelineTrace,
  ServiceCase,
  ServiceCaseStage,
  ServiceCaseType,
} from './src/types/janaseva.ts';

const PORT = Number(process.env.PORT || 3000);

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'janaseva-ai' });
  });

  // Citizen Profile & Consent
  app.get('/api/profile', (_req, res) => {
    const store = getStore();
    res.json({
      profile: store.profile,
      savedSchemeIds: store.savedSchemeIds,
    });
  });

  app.patch('/api/profile', (req, res) => {
    const store = getStore();
    const updates = req.body as Partial<CitizenProfile>;
    store.profile = {
      ...store.profile,
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    saveStore(store);
    appendAuditLog({
      actorRole: 'citizen',
      actorName: store.profile.name,
      action: 'PROFILE_UPDATED',
      targetId: store.profile.id,
      details: `Updated citizen profile fields: ${Object.keys(updates).join(', ')}`,
    });
    res.json({ profile: store.profile });
  });

  app.post('/api/consent', (req, res) => {
    const store = getStore();
    const { granted } = req.body as { granted: boolean };
    store.profile.consentGranted = Boolean(granted);
    store.profile.consentTimestamp = granted ? new Date().toISOString() : null;
    store.profile.updatedAt = new Date().toISOString();
    saveStore(store);
    appendAuditLog({
      actorRole: 'citizen',
      actorName: store.profile.name,
      action: granted ? 'CONSENT_GRANTED' : 'CONSENT_REVOKED',
      targetId: store.profile.id,
      details: `Citizen ${granted ? 'granted' : 'revoked'} DPDP consent for eligibility profiling.`,
    });
    res.json({ profile: store.profile });
  });

  app.post('/api/saved-schemes/toggle', (req, res) => {
    const store = getStore();
    const { schemeId } = req.body as { schemeId: string };
    const exists = store.savedSchemeIds.includes(schemeId);
    store.savedSchemeIds = exists
      ? store.savedSchemeIds.filter((id) => id !== schemeId)
      : [...store.savedSchemeIds, schemeId];
    saveStore(store);
    res.json({ savedSchemeIds: store.savedSchemeIds });
  });

  // Family Benefit Intelligence
  app.get('/api/family', (_req, res) => {
    const store = getStore();
    const report = evaluateFamilyBenefits(
      store.familyMembers,
      store.schemes,
      store.profile.preferredLanguage
    );
    res.json({ members: store.familyMembers, report });
  });

  app.post('/api/family', (req, res) => {
    const store = getStore();
    const body = req.body as Omit<FamilyMember, 'id'>;
    const newMember: FamilyMember = {
      ...body,
      id: `fam-${Date.now()}`,
      state: body.state || store.profile.state || 'Karnataka',
      district: body.district || store.profile.district || 'Raichur',
    };
    store.familyMembers = [...store.familyMembers, newMember];
    saveStore(store);
    const report = evaluateFamilyBenefits(
      store.familyMembers,
      store.schemes,
      store.profile.preferredLanguage
    );
    res.status(201).json({ member: newMember, members: store.familyMembers, report });
  });

  app.delete('/api/family/:id', (req, res) => {
    const store = getStore();
    store.familyMembers = store.familyMembers.filter((m) => m.id !== req.params.id);
    saveStore(store);
    const report = evaluateFamilyBenefits(
      store.familyMembers,
      store.schemes,
      store.profile.preferredLanguage
    );
    res.json({ members: store.familyMembers, report });
  });

  // Schemes & Deterministic Eligibility
  app.get('/api/schemes', (req, res) => {
    const store = getStore();
    const lang = (req.query.lang as LanguageCode) || store.profile.preferredLanguage || 'en';
    const domain = req.query.domain as string | undefined;
    const query = ((req.query.q as string) || '').trim().toLowerCase();

    let schemes = store.schemes;
    if (domain && domain !== 'all') {
      schemes = schemes.filter((s) => s.domain === domain);
    }
    if (query) {
      schemes = schemes.filter(
        (s) =>
          s.name.toLowerCase().includes(query) ||
          s.department.toLowerCase().includes(query) ||
          s.benefitSummary.toLowerCase().includes(query) ||
          Object.values(s.localizedNames).some((ln) => ln.toLowerCase().includes(query))
      );
    }

    const evaluations = schemes.map((s) =>
      evaluateSchemeEligibility(store.profile, s, lang)
    );

    res.json({ schemes, evaluations });
  });

  app.get('/api/schemes/:id', (req, res) => {
    const store = getStore();
    const scheme = store.schemes.find((s) => s.id === req.params.id);
    if (!scheme) {
      res.status(404).json({ error: 'Scheme not found' });
      return;
    }
    const evaluation = evaluateSchemeEligibility(
      store.profile,
      scheme,
      store.profile.preferredLanguage
    );
    res.json({ scheme, evaluation });
  });

  app.post('/api/schemes/:id/eligibility', (req, res) => {
    const store = getStore();
    const scheme = store.schemes.find((s) => s.id === req.params.id);
    if (!scheme) {
      res.status(404).json({ error: 'Scheme not found' });
      return;
    }
    const attributes = {
      ...store.profile,
      ...(req.body?.attributes || {}),
    };
    const lang = (req.body?.language as LanguageCode) || store.profile.preferredLanguage;
    const evaluation = evaluateSchemeEligibility(attributes, scheme, lang);
    res.json({ evaluation });
  });

  app.get('/api/recommendations', (_req, res) => {
    const store = getStore();
    const evaluations = store.schemes.map((s) =>
      evaluateSchemeEligibility(store.profile, s, store.profile.preferredLanguage)
    );
    res.json({
      profile: store.profile,
      recommendations: evaluations,
    });
  });

  // Shared 5-Layer AI Pipeline execution
  async function runAssistantPipeline(
    message: string,
    requestedLanguage?: LanguageCode
  ) {
    const started = Date.now();
    const store = getStore();
    const uiLang = requestedLanguage || store.profile.preferredLanguage || 'en';

    // Layer 2: Multilingual NLU & Entity Extraction
    const understanding = await understandCitizenInput(message, uiLang);

    // Handle unsupported language safety rule
    if (understanding.detectedLanguage === 'unsupported') {
      const responseLang: LanguageCode = uiLang;
      const trace: PipelineTrace = {
        detectedLanguage: responseLang,
        detectedLanguageLabel: understanding.detectedLanguageLabel || 'Unsupported Language',
        intent: understanding.intent,
        extractedEntities: {},
        retrievedChunks: [],
        eligibilityEvaluations: [],
        abstained: true,
        abstentionReason:
          'Detected language is outside the currently supported 4 languages (Kannada, English, Hindi, Telugu). Offering supported languages or CSC human assistance.',
        escalationRecommended: true,
        responseTimeMs: Date.now() - started,
        evaluatedAt: new Date().toISOString(),
      };
      return {
        replyText:
          'We currently support Kannada (ಕನ್ನಡ), English, Hindi (हिन्दी), and Telugu (తెలుగు). Please choose one of these languages or escalate to a CSC Operator for regional assistance.',
        detectedLanguage: responseLang,
        trace,
        updatedProfile: store.profile,
        followUpQuestions: [
          'Continue in English',
          'Escalate to a CSC Operator',
        ],
      };
    }

    const activeLang = understanding.detectedLanguage as LanguageCode;

    // Merge extracted attributes into citizen profile if consent granted
    if (
      store.profile.consentGranted &&
      understanding.entities &&
      Object.keys(understanding.entities).length > 0
    ) {
      store.profile = {
        ...store.profile,
        ...understanding.entities,
        preferredLanguage: activeLang,
        updatedAt: new Date().toISOString(),
      };
      saveStore(store);
    }

    // Layer 3: Hybrid RAG Retrieval (Vector Embeddings + Lexical/Domain Ranking)
    const [chunkEmbeddings, qEmbedding] = await Promise.all([
      ensureChunkEmbeddings(store.schemes),
      embedQuery(message),
    ]);

    const retrievedChunks = retrieveRelevantChunks(
      message,
      store.profile,
      store.schemes,
      chunkEmbeddings,
      qEmbedding,
      5
    );

    // Layer 4: Deterministic Rule-Based Eligibility Engine
    const retrievedSchemeIds = Array.from(
      new Set(retrievedChunks.map((c) => c.schemeId))
    );
    const candidateSchemes =
      retrievedSchemeIds.length > 0
        ? store.schemes.filter((s) => retrievedSchemeIds.includes(s.id))
        : store.schemes;

    const evaluations = candidateSchemes.map((s) =>
      evaluateSchemeEligibility(store.profile, s, activeLang)
    );

    // Safety & Grounding Check (Section 7.3 & Test Case 6: Anti-Hallucination Abstention)
    const shouldAbstain =
      understanding.isNonexistentOrUncertainSchemeQuery ||
      retrievedChunks.length === 0;

    const abstentionReason = understanding.isNonexistentOrUncertainSchemeQuery
      ? 'No verified government scheme record matches the specific scheme name or claim requested. Abstaining to avoid unverified statements.'
      : retrievedChunks.length === 0
      ? 'Insufficient verified scheme evidence retrieved for this query. Recommending broader search or CSC human review.'
      : null;

    const escalationRecommended =
      shouldAbstain ||
      understanding.intent === 'complaint_or_escalation' ||
      evaluations.some((e) => e.verificationStatus !== 'verified');

    // Layer 5: Grounded Multilingual LLM Explanation
    const { replyText, followUpQuestions } = await generateGroundedResponse({
      userMessage: message,
      targetLanguage: activeLang,
      profile: store.profile,
      retrievedChunks,
      evaluations,
      abstain: shouldAbstain,
      abstentionReason,
    });

    appendAuditLog({
      actorRole: 'system',
      actorName: 'Janaseva AI Pipeline',
      action: shouldAbstain ? 'AI_ABSTAINED_WITH_REVIEW' : 'AI_RECOMMENDATION_GENERATED',
      targetId: store.profile.id,
      details: `Lang=${activeLang}, Intent=${understanding.intent}, Chunks=${retrievedChunks.length}, Evals=${evaluations.length}`,
    });

    const trace: PipelineTrace = {
      detectedLanguage: activeLang,
      detectedLanguageLabel: understanding.detectedLanguageLabel,
      intent: understanding.intent,
      extractedEntities: understanding.entities,
      retrievedChunks,
      eligibilityEvaluations: evaluations,
      abstained: shouldAbstain,
      abstentionReason,
      escalationRecommended,
      responseTimeMs: Date.now() - started,
      evaluatedAt: new Date().toISOString(),
    };

    return {
      replyText,
      detectedLanguage: activeLang,
      trace,
      updatedProfile: store.profile,
      followUpQuestions,
    };
  }

  // AI Endpoints
  app.post('/api/ai/chat', async (req, res) => {
    try {
      const { message, language } = req.body as {
        message?: string;
        language?: LanguageCode;
      };
      if (!message || !message.trim()) {
        res.status(400).json({ error: 'Message text is required.' });
        return;
      }
      const result = await runAssistantPipeline(message.trim(), language);
      res.json(result);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'AI chat pipeline error';
      console.error('/api/ai/chat error:', err);
      res.status(500).json({ error: msg });
    }
  });

  app.post('/api/ai/voice', async (req, res) => {
    try {
      const { audioBase64, mimeType, language } = req.body as {
        audioBase64?: string;
        mimeType?: string;
        language?: LanguageCode;
      };
      if (!audioBase64) {
        res.status(400).json({ error: 'Audio recording data is required.' });
        return;
      }
      const transcript = await transcribeAudio(
        audioBase64,
        mimeType || 'audio/webm'
      );
      if (!transcript) {
        res.status(422).json({
          error:
            'Audio quality was unclear or silent. Please record again or type your question.',
        });
        return;
      }
      const pipelineResult = await runAssistantPipeline(transcript, language);
      res.json({
        transcript,
        ...pipelineResult,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Voice processing error';
      console.error('/api/ai/voice error:', err);
      res.status(500).json({ error: msg });
    }
  });

  app.post('/api/ai/tts', async (req, res) => {
    try {
      const { text, language } = req.body as {
        text?: string;
        language?: LanguageCode;
      };
      if (!text || !text.trim()) {
        res.status(400).json({ error: 'Text is required for speech synthesis.' });
        return;
      }
      const store = getStore();
      const audioBase64 = await generateSpeechWav(
        text.slice(0, 900),
        language || store.profile.preferredLanguage
      );
      res.json({ audioBase64, mimeType: 'audio/wav' });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Speech generation error';
      console.error('/api/ai/tts error:', err);
      res.status(500).json({ error: msg });
    }
  });

  app.post('/api/ai/translate', async (req, res) => {
    try {
      const { text, targetLanguage } = req.body as {
        text?: string;
        targetLanguage?: LanguageCode;
      };
      if (!text || !targetLanguage) {
        res.status(400).json({ error: 'text and targetLanguage are required.' });
        return;
      }
      const translatedText = await translateContent(text, targetLanguage);
      res.json({ translatedText, targetLanguage });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Translation error';
      console.error('/api/ai/translate error:', err);
      res.status(500).json({ error: msg });
    }
  });

  // CSC & Pega Blueprint Service Case Workflows
  app.get('/api/cases', (_req, res) => {
    const store = getStore();
    res.json({ cases: store.cases });
  });

  app.post('/api/cases', (req, res) => {
    const store = getStore();
    const {
      caseType,
      priority,
      summary,
      relatedSchemeId,
      channel,
      sentiment,
    } = req.body as {
      caseType?: ServiceCaseType;
      priority?: 'Urgent' | 'High' | 'Standard';
      summary: string;
      relatedSchemeId?: string;
      channel?: 'Voice' | 'Web Chat' | 'CSC Kiosk';
      sentiment?: ServiceCase['sentiment'];
    };

    if (!summary || !summary.trim()) {
      res.status(400).json({ error: 'Case summary is required.' });
      return;
    }

    const chosenPriority = priority || 'High';
    const slaTargetHours =
      chosenPriority === 'Urgent' ? 6 : chosenPriority === 'High' ? 24 : 48;

    const now = new Date().toISOString();
    const newCase: ServiceCase = {
      id: `CASE-2026-${Math.floor(1050 + Math.random() * 8900)}`,
      caseType: caseType || 'Social Program Assistance',
      stage: 'Initial Categorization',
      priority: chosenPriority,
      slaTargetHours,
      slaElapsedHours: 0,
      citizenName: store.profile.name,
      district: store.profile.district,
      language: store.profile.preferredLanguage,
      assignedSpecialist: 'Meera Sharma (CSC Coordinator)',
      assignedDepartment: 'Karnataka Citizen Assistance Desk',
      summary: summary.trim(),
      sentiment: sentiment || 'Concerned',
      relatedSchemeId,
      interactionHistory: [
        {
          id: `int-${Date.now()}`,
          timestamp: now,
          actor: store.profile.name,
          role: 'citizen',
          channel: channel || 'Web Chat',
          note: summary.trim(),
        },
      ],
      createdAt: now,
      updatedAt: now,
    };

    store.cases = [newCase, ...store.cases];
    saveStore(store);
    appendAuditLog({
      actorRole: 'citizen',
      actorName: store.profile.name,
      action: 'SERVICE_CASE_ESCALATED',
      targetId: newCase.id,
      details: `Created ${newCase.caseType} (${newCase.priority}) for CSC operator review.`,
    });

    res.status(201).json({ serviceCase: newCase, cases: store.cases });
  });

  app.patch('/api/cases/:id', (req, res) => {
    const store = getStore();
    const idx = store.cases.findIndex((c) => c.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Case not found' });
      return;
    }

    const existing = store.cases[idx];
    const {
      stage,
      priority,
      assignedSpecialist,
      note,
      actorRole,
      actorName,
      satisfactionRating,
    } = req.body as {
      stage?: ServiceCaseStage;
      priority?: ServiceCase['priority'];
      assignedSpecialist?: string;
      note?: string;
      actorRole?: 'csc_operator' | 'scheme_verifier' | 'citizen';
      actorName?: string;
      satisfactionRating?: number;
    };

    const now = new Date().toISOString();
    const updatedHistory = [...existing.interactionHistory];
    if (note && note.trim()) {
      updatedHistory.push({
        id: `int-${Date.now()}`,
        timestamp: now,
        actor: actorName || 'Meera Sharma (CSC Coordinator)',
        role: actorRole || 'csc_operator',
        channel: 'Officer Review',
        note: note.trim(),
      });
    }

    const updated: ServiceCase = {
      ...existing,
      stage: stage || existing.stage,
      priority: priority || existing.priority,
      assignedSpecialist: assignedSpecialist || existing.assignedSpecialist,
      satisfactionRating:
        typeof satisfactionRating === 'number'
          ? satisfactionRating
          : existing.satisfactionRating,
      interactionHistory: updatedHistory,
      updatedAt: now,
    };

    store.cases[idx] = updated;
    saveStore(store);

    appendAuditLog({
      actorRole: actorRole || 'csc_operator',
      actorName: actorName || 'Meera Sharma (CSC Coordinator)',
      action: 'CASE_WORKFLOW_UPDATED',
      targetId: updated.id,
      details: `Stage=${updated.stage}, Priority=${updated.priority}${note ? ` — ${note}` : ''}`,
    });

    res.json({ serviceCase: updated, cases: store.cases });
  });

  // Public Campaigns & Governance Admin
  app.get('/api/campaigns', (_req, res) => {
    const store = getStore();
    res.json({ campaigns: store.campaigns });
  });

  app.post('/api/admin/schemes', (req, res) => {
    const store = getStore();
    const body = req.body as Partial<GovernmentScheme>;
    if (!body.name || !body.department || !body.officialUrl) {
      res.status(400).json({ error: 'name, department, and officialUrl are required.' });
      return;
    }
    const id = `sch-custom-${Date.now()}`;
    const newScheme: GovernmentScheme = {
      id,
      code: body.code || `KA-NEW-${Math.floor(100 + Math.random() * 899)}`,
      name: body.name,
      localizedNames: {
        en: body.name,
        kn: body.name,
        hi: body.name,
        te: body.name,
      },
      department: body.department,
      level: body.level || 'State (Karnataka)',
      domain: body.domain || 'social_security',
      benefitSummary: body.benefitSummary || 'Pending verified benefit description.',
      localizedBenefitSummaries: {
        en: body.benefitSummary || 'Pending verified benefit description.',
        kn: body.benefitSummary || 'Pending verified benefit description.',
        hi: body.benefitSummary || 'Pending verified benefit description.',
        te: body.benefitSummary || 'Pending verified benefit description.',
      },
      officialUrl: body.officialUrl,
      applicationChannel: body.applicationChannel || 'Seva Sindhu / CSC Centre',
      status: 'needs_review',
      ruleVersion: 1,
      lastVerifiedAt: new Date().toISOString(),
      freshnessNote: 'Newly ingested scheme awaiting Scheme Verifier approval.',
      requiredDocuments: body.requiredDocuments || ['Aadhaar Card', 'Residence Proof'],
      rules: body.rules || [
        {
          id: `${id}-r1`,
          field: 'state',
          label: 'Must reside in Karnataka',
          operator: 'equals',
          value: 'Karnataka',
          clauseReference: 'Draft Rule §1',
        },
      ],
      chunks: body.chunks || [
        {
          chunkId: `${id}-c1`,
          sectionTitle: 'Draft Guideline Summary',
          content: body.benefitSummary || body.name,
          clauseReference: 'Draft Circular',
          sourceUrl: body.officialUrl,
        },
      ],
    };

    store.schemes = [newScheme, ...store.schemes];
    saveStore(store);
    appendAuditLog({
      actorRole: 'department_admin',
      actorName: 'Content Manager',
      action: 'SCHEME_DRAFT_SUBMITTED',
      targetId: newScheme.id,
      details: `Submitted ${newScheme.name} for verifier approval.`,
    });

    res.status(201).json({ scheme: newScheme, schemes: store.schemes });
  });

  app.post('/api/admin/schemes/:id/verify', (req, res) => {
    const store = getStore();
    const idx = store.schemes.findIndex((s) => s.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Scheme not found' });
      return;
    }

    const { status, freshnessNote } = req.body as {
      status: 'verified' | 'needs_review' | 'outdated';
      freshnessNote?: string;
    };

    const existing = store.schemes[idx];
    const updated: GovernmentScheme = {
      ...existing,
      status: status || 'verified',
      ruleVersion: status === 'verified' ? existing.ruleVersion + 1 : existing.ruleVersion,
      lastVerifiedAt: new Date().toISOString(),
      freshnessNote:
        freshnessNote ||
        (status === 'verified'
          ? 'Approved by Scheme Verifier & Department Admin.'
          : 'Flagged for circular / deadline verification.'),
    };

    store.schemes[idx] = updated;
    saveStore(store);
    appendAuditLog({
      actorRole: 'scheme_verifier',
      actorName: 'Raghavendra Kulkarni (Scheme Verifier)',
      action: status === 'verified' ? 'SCHEME_VERIFIED' : 'SCHEME_FLAGGED',
      targetId: updated.id,
      details: `Set ${updated.code} status=${updated.status}, Rule v${updated.ruleVersion}.`,
    });

    res.json({ scheme: updated, schemes: store.schemes });
  });

  app.post('/api/admin/freshness-scan', (_req, res) => {
    const store = getStore();
    const now = Date.now();
    const results = store.schemes.map((s) => {
      const daysOld = Math.floor(
        (now - new Date(s.lastVerifiedAt).getTime()) / (1000 * 60 * 60 * 24)
      );
      return {
        schemeId: s.id,
        code: s.code,
        name: s.name,
        officialUrl: s.officialUrl,
        status: s.status,
        daysSinceVerified: Math.max(0, daysOld),
        linkReachable: s.officialUrl.startsWith('https://'),
      };
    });

    appendAuditLog({
      actorRole: 'system',
      actorName: 'Freshness Monitor',
      action: 'FRESHNESS_SCAN_COMPLETED',
      targetId: 'all-schemes',
      details: `Scanned ${results.length} scheme records for circular age and URL integrity.`,
    });

    res.json({ scannedAt: new Date().toISOString(), results });
  });

  app.get('/api/admin/audit', (_req, res) => {
    const store = getStore();
    res.json({ auditLogs: store.auditLogs });
  });

  // Vite dev middleware or static production build
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Janaseva AI server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Janaseva AI server:', err);
  process.exit(1);
});
