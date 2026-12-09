import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type {
  CitizenAttributes,
  CitizenProfile,
  EligibilityEvaluation,
  GovernmentScheme,
  LanguageCode,
  RetrievedEvidence,
} from '../src/types/janaseva.ts';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in server environment.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function getTtsClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in server environment.');
  }
  return new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export interface ExtractedUnderstanding {
  detectedLanguage: 'en' | 'kn' | 'hi' | 'te' | 'unsupported';
  detectedLanguageLabel: string;
  intent: string;
  isNonexistentOrUncertainSchemeQuery: boolean;
  entities: Partial<CitizenAttributes>;
}

const LANGUAGE_LABELS: Record<LanguageCode, string> = {
  en: 'English',
  kn: 'Kannada (ಕನ್ನಡ)',
  hi: 'Hindi (हिन्दी)',
  te: 'Telugu (తెలుగు)',
};

export async function understandCitizenInput(
  userMessage: string,
  preferredLanguage: LanguageCode
): Promise<ExtractedUnderstanding> {
  const ai = getAiClient();

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Analyze this citizen message for a Karnataka & India government welfare scheme assistant.
Preferred UI language: ${preferredLanguage} (${LANGUAGE_LABELS[preferredLanguage]}).
Message: "${userMessage}"

Tasks:
1. Detect the actual language of the message: "en" (English), "kn" (Kannada), "hi" (Hindi), "te" (Telugu), or "unsupported" if clearly another language.
2. Classify intent into one of: "scheme_discovery", "eligibility_check", "document_guidance", "family_benefits", "complaint_or_escalation", "nonexistent_or_unverified_inquiry", "general_greeting".
3. Set isNonexistentOrUncertainSchemeQuery = true ONLY if the user specifically asks about a fictional/made-up scheme name or an obscure scheme clearly not among Indian/Karnataka welfare schemes.
4. Extract ONLY attributes explicitly stated in the message (leave others null/omitted).`,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          detectedLanguage: {
            type: Type.STRING,
            description: 'One of en, kn, hi, te, unsupported',
          },
          detectedLanguageLabel: {
            type: Type.STRING,
            description: 'Human readable language name',
          },
          intent: {
            type: Type.STRING,
          },
          isNonexistentOrUncertainSchemeQuery: {
            type: Type.BOOLEAN,
          },
          entities: {
            type: Type.OBJECT,
            properties: {
              state: { type: Type.STRING },
              district: { type: Type.STRING },
              age: { type: Type.INTEGER },
              gender: { type: Type.STRING },
              occupation: {
                type: Type.STRING,
                description:
                  'One of: farmer, student, unemployed_graduate, homemaker, daily_wage, senior_retired, salaried, self_employed',
              },
              annualIncome: { type: Type.NUMBER },
              landholdingAcres: { type: Type.NUMBER },
              socialCategory: {
                type: Type.STRING,
                description: 'One of: General, OBC, SC, ST, Minority, EWS',
              },
              educationLevel: {
                type: Type.STRING,
                description:
                  'One of: primary, secondary, pre_university, diploma, undergraduate, postgraduate',
              },
              disabilityStatus: { type: Type.BOOLEAN },
              isBplOrRationCardHolder: { type: Type.BOOLEAN },
              isIncomeTaxPayer: { type: Type.BOOLEAN },
            },
          },
        },
        required: [
          'detectedLanguage',
          'detectedLanguageLabel',
          'intent',
          'isNonexistentOrUncertainSchemeQuery',
        ],
      },
    },
  });

  const raw = (response.text ?? '{}').trim();
  const parsed = JSON.parse(raw) as ExtractedUnderstanding;

  const cleanEntities: Partial<CitizenAttributes> = {};
  if (parsed.entities) {
    const e = parsed.entities;
    if (e.state) cleanEntities.state = e.state;
    if (e.district) cleanEntities.district = e.district;
    if (typeof e.age === 'number' && e.age > 0 && e.age < 120) cleanEntities.age = e.age;
    if (e.gender && ['male', 'female', 'other'].includes(e.gender)) {
      cleanEntities.gender = e.gender;
    }
    if (
      e.occupation &&
      [
        'farmer',
        'student',
        'unemployed_graduate',
        'homemaker',
        'daily_wage',
        'senior_retired',
        'salaried',
        'self_employed',
      ].includes(e.occupation)
    ) {
      cleanEntities.occupation = e.occupation;
    }
    if (typeof e.annualIncome === 'number' && e.annualIncome >= 0) {
      cleanEntities.annualIncome = e.annualIncome;
    }
    if (typeof e.landholdingAcres === 'number' && e.landholdingAcres >= 0) {
      cleanEntities.landholdingAcres = e.landholdingAcres;
    }
    if (
      e.socialCategory &&
      ['General', 'OBC', 'SC', 'ST', 'Minority', 'EWS'].includes(e.socialCategory)
    ) {
      cleanEntities.socialCategory = e.socialCategory;
    }
    if (
      e.educationLevel &&
      [
        'primary',
        'secondary',
        'pre_university',
        'diploma',
        'undergraduate',
        'postgraduate',
      ].includes(e.educationLevel)
    ) {
      cleanEntities.educationLevel = e.educationLevel;
    }
    if (typeof e.disabilityStatus === 'boolean') {
      cleanEntities.disabilityStatus = e.disabilityStatus;
    }
    if (typeof e.isBplOrRationCardHolder === 'boolean') {
      cleanEntities.isBplOrRationCardHolder = e.isBplOrRationCardHolder;
    }
    if (typeof e.isIncomeTaxPayer === 'boolean') {
      cleanEntities.isIncomeTaxPayer = e.isIncomeTaxPayer;
    }
  }

  return {
    detectedLanguage: parsed.detectedLanguage || preferredLanguage,
    detectedLanguageLabel:
      parsed.detectedLanguageLabel ||
      LANGUAGE_LABELS[
        (parsed.detectedLanguage as LanguageCode) in LANGUAGE_LABELS
          ? (parsed.detectedLanguage as LanguageCode)
          : preferredLanguage
      ],
    intent: parsed.intent || 'scheme_discovery',
    isNonexistentOrUncertainSchemeQuery: Boolean(parsed.isNonexistentOrUncertainSchemeQuery),
    entities: cleanEntities,
  };
}

// Cache scheme chunk embeddings in memory so RAG queries stay fast
const chunkEmbeddingsCache = new Map<string, number[]>();

export async function ensureChunkEmbeddings(
  schemes: GovernmentScheme[]
): Promise<Map<string, number[]>> {
  const missingChunks: { chunkId: string; text: string }[] = [];
  for (const scheme of schemes) {
    for (const chunk of scheme.chunks) {
      if (!chunkEmbeddingsCache.has(chunk.chunkId)) {
        missingChunks.push({
          chunkId: chunk.chunkId,
          text: `${scheme.name} (${scheme.department}, ${scheme.domain}): ${chunk.sectionTitle}. ${chunk.content}`,
        });
      }
    }
  }

  if (missingChunks.length > 0) {
    try {
      const ai = getAiClient();
      const result = await ai.models.embedContent({
        model: 'gemini-embedding-2',
        contents: missingChunks.map((c) => c.text),
      });
      if (result.embeddings && result.embeddings.length === missingChunks.length) {
        for (let i = 0; i < missingChunks.length; i++) {
          const values = result.embeddings[i]?.values;
          if (values && values.length > 0) {
            chunkEmbeddingsCache.set(missingChunks[i].chunkId, values);
          }
        }
      }
    } catch (err) {
      console.warn('Chunk embedding fallback to lexical/domain retrieval:', err);
    }
  }

  return chunkEmbeddingsCache;
}

export async function embedQuery(query: string): Promise<number[] | undefined> {
  try {
    const ai = getAiClient();
    const result = await ai.models.embedContent({
      model: 'gemini-embedding-2',
      contents: query,
    });
    return result.embeddings?.[0]?.values;
  } catch (err) {
    console.warn('Query embedding fallback to lexical/domain retrieval:', err);
    return undefined;
  }
}

export async function generateGroundedResponse(params: {
  userMessage: string;
  targetLanguage: LanguageCode;
  profile: CitizenProfile;
  retrievedChunks: RetrievedEvidence[];
  evaluations: EligibilityEvaluation[];
  abstain: boolean;
  abstentionReason: string | null;
}): Promise<{ replyText: string; followUpQuestions: string[] }> {
  const ai = getAiClient();
  const langName = LANGUAGE_LABELS[params.targetLanguage];

  const evidenceBlock = params.retrievedChunks
    .map(
      (c, i) =>
        `[Source ${i + 1}] ${c.schemeName} — ${c.sectionTitle} (${c.clauseReference}, ${c.sourceUrl}): ${c.content}`
    )
    .join('\n');

  const evalBlock = params.evaluations
    .slice(0, 6)
    .map((ev) => {
      const passed = ev.passedRules.map((r) => r.label).join('; ') || 'None';
      const failed = ev.failedRules.map((r) => `${r.label} (Actual: ${String(r.actualValue)})`).join('; ') || 'None';
      const missing = ev.missingFields.map((r) => r.field).join(', ') || 'None';
      return `- ${ev.schemeName}: Status=${ev.status} (Verification=${ev.verificationStatus}, Rule v${ev.ruleVersion})
  Passed: ${passed}
  Failed: ${failed}
  Missing fields: ${missing}
  Documents: ${ev.requiredDocuments.join(', ')}
  Official Link: ${ev.officialUrl}${ev.cautionNote ? `\n  Caution: ${ev.cautionNote}` : ''}`;
    })
    .join('\n');

  const systemInstruction = `You are Janaseva AI, a transparent, strictly grounded Multilingual Government Scheme Discovery Assistant for Karnataka & India.

CRITICAL SAFETY & GROUNDING RULES:
1. Respond ENTIRELY in ${langName} (script and natural conversational register appropriate for rural & urban citizens).
2. NEVER make up schemes, benefit amounts, or rules not present in the Verified Evidence and Rule Engine Evaluation below.
3. NEVER claim official approval. Always frame positive matches as "preliminary / potentially eligible based on verified rules" and note that the official Government Department makes final decisions.
4. If ABSTAIN is true (${params.abstain}), clearly explain why you cannot verify the claim (${params.abstentionReason ?? 'insufficient verified evidence'}), do NOT invent scheme details, and advise escalating to a CSC Operator or official portal.
5. If a scheme has Verification=needs_review or outdated, explicitly state it is pending verifier review and should not be treated as confirmed.
6. Include clear, practical guidance: why rules passed/failed, required documents, and official application portals. Keep the response warm, structured, and concise (under 220 words).`;

  const prompt = `Citizen Profile:
Name: ${params.profile.name}, District: ${params.profile.district}, State: ${params.profile.state}, Age: ${params.profile.age ?? 'Unknown'}, Gender: ${params.profile.gender ?? 'Unknown'}, Occupation: ${params.profile.occupation ?? 'Unknown'}, Annual Income: ${params.profile.annualIncome ?? 'Unknown'}, Landholding (acres): ${params.profile.landholdingAcres ?? 'Unknown'}, Category: ${params.profile.socialCategory ?? 'Unknown'}, Ration Card: ${params.profile.isBplOrRationCardHolder ?? 'Unknown'}, Tax Payer: ${params.profile.isIncomeTaxPayer ?? 'Unknown'}

Citizen Message: "${params.userMessage}"

ABSTAIN FLAG: ${params.abstain}
ABSTENTION REASON: ${params.abstentionReason ?? 'None'}

VERIFIED RAG EVIDENCE:
${evidenceBlock || 'No verified scheme chunks matched.'}

DETERMINISTIC RULE ENGINE RESULTS:
${evalBlock || 'No rule evaluations applicable.'}

Return JSON with:
- replyText: The citizen-facing response in ${langName}.
- followUpQuestions: Up to 2 short suggested follow-up prompts or missing-profile questions in ${langName}.`;

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      systemInstruction,
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          replyText: { type: Type.STRING },
          followUpQuestions: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
        required: ['replyText', 'followUpQuestions'],
      },
    },
  });

  const parsed = JSON.parse((response.text ?? '{}').trim()) as {
    replyText?: string;
    followUpQuestions?: string[];
  };

  return {
    replyText: parsed.replyText || 'Unable to generate grounded explanation.',
    followUpQuestions: Array.isArray(parsed.followUpQuestions)
      ? parsed.followUpQuestions.slice(0, 2)
      : [],
  };
}

export async function transcribeAudio(
  base64Audio: string,
  mimeType: string
): Promise<string> {
  const ai = getAiClient();
  const response = await ai.models.generateContent({
    model: 'gemini-3.5-transcribe',
    contents: {
      parts: [
        {
          inlineData: {
            mimeType,
            data: base64Audio,
          },
        },
        {
          text: 'Transcribe this spoken citizen query accurately in its original language (Kannada, English, Hindi, or Telugu). Return only the transcript text.',
        },
      ],
    },
  });

  return (response.text ?? '').trim();
}

export async function generateSpeechWav(
  text: string,
  language: LanguageCode
): Promise<string> {
  const ttsAi = getTtsClient();
  const langLabel = LANGUAGE_LABELS[language];

  const response = await ttsAi.models.generateContent({
    model: 'gemini-3.8-flash-lite-tts',
    contents: [
      {
        role: 'user',
        parts: [
          {
            text,
            speechMetadata: {
              style: `Warm, clear, respectful citizen helpline assistant speaking in ${langLabel}`,
            },
          },
        ],
      },
    ],
    config: {
      responseModalities: ['AUDIO'],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: 'Kore' },
        },
      },
    },
  });

  const base64Audio =
    response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  if (!base64Audio) {
    throw new Error('TTS model did not return audio data.');
  }
  return base64Audio;
}

export async function translateContent(
  text: string,
  targetLanguage: LanguageCode
): Promise<string> {
  const ai = getAiClient();
  const langLabel = LANGUAGE_LABELS[targetLanguage];

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Translate the following government scheme guidance accurately into ${langLabel}, keeping scheme names, rupee amounts, and official URLs intact:\n\n${text}`,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
    },
  });

  return (response.text ?? '').trim();
}
