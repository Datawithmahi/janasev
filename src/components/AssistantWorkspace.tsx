import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  FileText,
  HelpCircle,
  Languages,
  Mic,
  Send,
  Square,
  UserCheck,
  Volume2,
  XCircle,
} from 'lucide-react';
import { DEMO_SCENARIOS, LANGUAGES, UI_STRINGS } from '../constants/uiCopy';
import type {
  ChatAssistantResponse,
  CitizenProfile,
  EligibilityEvaluation,
  LanguageCode,
  PipelineTrace,
} from '../types/janaseva';

interface ChatMessageItem {
  id: string;
  role: 'citizen' | 'assistant';
  text: string;
  language: LanguageCode;
  timestamp: string;
  trace?: PipelineTrace;
  followUpQuestions?: string[];
  translatedFrom?: LanguageCode;
}

interface AssistantWorkspaceProps {
  language: LanguageCode;
  profile: CitizenProfile;
  onLanguageChange: (lang: LanguageCode) => void;
  onProfileUpdated: (profile: CitizenProfile) => void;
  onOpenProfileDrawer: () => void;
  onEscalateToCsc: (summary: string, schemeId?: string) => Promise<void>;
}

export const AssistantWorkspace: React.FC<AssistantWorkspaceProps> = ({
  language,
  profile,
  onLanguageChange,
  onProfileUpdated,
  onOpenProfileDrawer,
  onEscalateToCsc,
}) => {
  const strings = UI_STRINGS[language];
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const [recording, setRecording] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [playingAudioId, setPlayingAudioId] = useState<string | null>(null);
  const [translatingId, setTranslatingId] = useState<string | null>(null);
  const [escalatedId, setEscalatedId] = useState<string | null>(null);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const activeAudioRef = useRef<HTMLAudioElement | null>(null);

  const latestTrace =
    [...messages].reverse().find((m) => m.role === 'assistant' && m.trace)?.trace || null;

  async function sendTextQuery(text: string, overrideLang?: LanguageCode) {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    setErrorMsg(null);
    const userMsg: ChatMessageItem = {
      id: `msg-u-${Date.now()}`,
      role: 'citizen',
      text: trimmed,
      language: overrideLang || language,
      timestamp: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setInputText('');
    setLoading(true);

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          language: overrideLang || language,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to process citizen query.');
      }
      const result = data as ChatAssistantResponse;

      if (result.detectedLanguage && result.detectedLanguage !== language) {
        onLanguageChange(result.detectedLanguage);
      }
      if (result.updatedProfile) {
        onProfileUpdated(result.updatedProfile);
      }

      const assistantMsg: ChatMessageItem = {
        id: `msg-a-${Date.now()}`,
        role: 'assistant',
        text: result.replyText,
        language: result.detectedLanguage,
        timestamp: result.trace.evaluatedAt,
        trace: result.trace,
        followUpQuestions: result.followUpQuestions,
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Network error reaching assistant.');
    } finally {
      setLoading(false);
    }
  }

  async function startVoiceRecording() {
    setErrorMsg(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : 'audio/mp4';
      const recorder = new MediaRecorder(stream, { mimeType });
      audioChunksRef.current = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) {
          audioChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(audioChunksRef.current, { type: mimeType });
        if (blob.size < 400) {
          setErrorMsg('Audio recording was too short. Please hold and speak clearly.');
          return;
        }
        setLoading(true);
        try {
          const buffer = await blob.arrayBuffer();
          const bytes = new Uint8Array(buffer);
          let binary = '';
          for (let i = 0; i < bytes.byteLength; i++) {
            binary += String.fromCharCode(bytes[i]);
          }
          const audioBase64 = btoa(binary);

          const res = await fetch('/api/ai/voice', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ audioBase64, mimeType, language }),
          });
          const data = await res.json();
          if (!res.ok) {
            throw new Error(data.error || 'Voice transcription failed.');
          }

          const userMsg: ChatMessageItem = {
            id: `msg-vu-${Date.now()}`,
            role: 'citizen',
            text: data.transcript,
            language: data.detectedLanguage || language,
            timestamp: new Date().toISOString(),
          };
          const assistantMsg: ChatMessageItem = {
            id: `msg-va-${Date.now()}`,
            role: 'assistant',
            text: data.replyText,
            language: data.detectedLanguage || language,
            timestamp: data.trace.evaluatedAt,
            trace: data.trace,
            followUpQuestions: data.followUpQuestions,
          };
          setMessages((prev) => [...prev, userMsg, assistantMsg]);
          if (data.updatedProfile) {
            onProfileUpdated(data.updatedProfile);
          }
          if (data.detectedLanguage) {
            onLanguageChange(data.detectedLanguage);
          }
        } catch (err) {
          setErrorMsg(err instanceof Error ? err.message : 'Voice processing failed.');
        } finally {
          setLoading(false);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch {
      setErrorMsg(
        'Microphone access was denied or unavailable. Please enable microphone permission or type your question.'
      );
    }
  }

  function stopVoiceRecording() {
    if (mediaRecorderRef.current && recording) {
      mediaRecorderRef.current.stop();
      setRecording(false);
    }
  }

  async function handlePlayTts(msg: ChatMessageItem) {
    if (playingAudioId === msg.id && activeAudioRef.current) {
      activeAudioRef.current.pause();
      setPlayingAudioId(null);
      return;
    }

    setPlayingAudioId(msg.id);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/ai/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: msg.text, language: msg.language }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Speech generation failed.');
      }
      const audio = new Audio(`data:${data.mimeType};base64,${data.audioBase64}`);
      activeAudioRef.current = audio;
      audio.onended = () => setPlayingAudioId(null);
      await audio.play();
    } catch (err) {
      setPlayingAudioId(null);
      setErrorMsg(err instanceof Error ? err.message : 'Audio playback error.');
    }
  }

  async function handleTranslateMessage(msg: ChatMessageItem, targetLang: LanguageCode) {
    if (msg.language === targetLang) return;
    setTranslatingId(msg.id);
    try {
      const res = await fetch('/api/ai/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: msg.text, targetLanguage: targetLang }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Translation failed.');
      setMessages((prev) =>
        prev.map((item) =>
          item.id === msg.id
            ? {
                ...item,
                text: data.translatedText,
                translatedFrom: item.language,
                language: targetLang,
              }
            : item
        )
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Translation failed.');
    } finally {
      setTranslatingId(null);
    }
  }

  async function handleEscalate(msg: ChatMessageItem) {
    const firstSchemeId = msg.trace?.eligibilityEvaluations[0]?.schemeId;
    const summary =
      msg.trace?.abstentionReason ||
      `Citizen requested CSC review after AI guidance (${msg.trace?.intent || 'scheme_discovery'}).`;
    await onEscalateToCsc(summary, firstSchemeId);
    setEscalatedId(msg.id);
  }

  function renderStatusBadge(ev: EligibilityEvaluation) {
    if (ev.status === 'POTENTIALLY_ELIGIBLE') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
          <CheckCircle2 className="h-3.5 w-3.5" />
          Potentially Eligible
        </span>
      );
    }
    if (ev.status === 'NOT_ELIGIBLE_BASED_ON_AVAILABLE_RULES') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700">
          <XCircle className="h-3.5 w-3.5" />
          Not Eligible (Rule Check)
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700">
        <HelpCircle className="h-3.5 w-3.5" />
        {ev.verificationStatus !== 'verified' ? 'Pending Verification' : 'Needs More Info'}
      </span>
    );
  }

  return (
    <div className="space-y-6">
      {/* Hero Banner Split */}
      <section className="grid grid-cols-1 items-stretch overflow-hidden rounded-xl border border-slate-200 bg-white lg:grid-cols-12">
        <div className="flex flex-col justify-between p-6 lg:col-span-7 lg:p-8">
          <div>
            <p className="text-xs font-medium text-slate-500">
              Karnataka & Central Public Infrastructure · Kannada · English · Hindi · Telugu
            </p>
            <h1 className="mt-2 max-w-2xl font-display text-2xl font-semibold tracking-tight text-slate-900 text-balance sm:text-3xl">
              {strings.heroTitle}
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600">
              {strings.heroSubtitle}
            </p>
          </div>

          <div className="mt-6 border-t border-slate-200 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-slate-600">
                <span className="font-medium text-slate-900">{profile.name}</span>
                <span className="mx-1.5 text-slate-300">·</span>
                <span>{profile.district}, {profile.state}</span>
                <span className="mx-1.5 text-slate-300">·</span>
                <span className="capitalize">{profile.occupation?.replace('_', ' ') || 'Citizen'}</span>
                {profile.landholdingAcres ? (
                  <>
                    <span className="mx-1.5 text-slate-300">·</span>
                    <span className="font-mono tabular-nums">{profile.landholdingAcres} acres</span>
                  </>
                ) : null}
              </div>
              <button
                type="button"
                onClick={onOpenProfileDrawer}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 whitespace-nowrap transition-colors hover:bg-slate-50"
              >
                Edit Citizen Profile
              </button>
            </div>
          </div>
        </div>

        <div className="relative min-h-[200px] border-t border-slate-200 bg-slate-100 lg:col-span-5 lg:border-t-0 lg:border-l">
          {!heroImgFailed ? (
            <img
              src="/src/assets/images/citizen_seva_hero_1796794771528.jpg"
              alt="Citizen receiving assistance with government welfare schemes at a Karnataka Seva Sindhu desk"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgFailed(true)}
              className="h-full w-full object-cover lg:h-full"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-blue-50 p-6 text-center">
              <UserCheck className="h-8 w-8 text-blue-700" />
              <p className="mt-2 text-sm font-medium text-slate-700">
                Karnataka Citizen Service & RAG Desk
              </p>
            </div>
          )}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/75 via-slate-950/25 to-transparent p-4">
            <p className="text-xs font-medium text-white">
              Assisted Self-Service & CSC Operator Handoff
            </p>
          </div>
        </div>
      </section>

      {/* Main Split: Conversational Voice/Text (Left) + Explainable Pipeline Inspector (Right) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Interaction Panel */}
        <section className="flex flex-col rounded-xl border border-slate-200 bg-white lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Multilingual Voice & Text Assistant
              </h2>
              <p className="text-xs text-slate-500">{strings.preliminaryDisclaimer}</p>
            </div>
          </div>

          {/* Preset Scenarios Strip */}
          <div className="border-b border-slate-200 bg-slate-50/70 px-5 py-3">
            <p className="mb-2 text-xs font-medium text-slate-600">
              Demonstration & Validation Scenarios
            </p>
            <div className="flex flex-wrap gap-2">
              {DEMO_SCENARIOS.map((sc) => (
                <button
                  key={sc.id}
                  type="button"
                  disabled={loading}
                  onClick={() => sendTextQuery(sc.prompt, sc.language)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-left text-xs font-medium text-slate-700 whitespace-nowrap transition-colors hover:border-blue-300 hover:bg-blue-50/50 hover:text-blue-800 disabled:opacity-50"
                >
                  {sc.label}
                </button>
              ))}
            </div>
          </div>

          {/* Conversation Thread */}
          <div className="flex-1 space-y-4 overflow-y-auto p-5" style={{ minHeight: '360px', maxHeight: '520px' }}>
            {messages.length === 0 ? (
              <div className="flex h-full min-h-[280px] flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/50 p-6 text-center">
                <Mic className="h-7 w-7 text-blue-700" />
                <h3 className="mt-3 font-display text-base font-semibold text-slate-900">
                  Ready for Citizen Voice or Text Input
                </h3>
                <p className="mt-1 max-w-md text-xs leading-relaxed text-slate-600">
                  Use the microphone button to speak in Kannada, English, Hindi, or Telugu, or pick a demonstration scenario above to inspect the full RAG & Rule Engine pipeline.
                </p>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.role === 'citizen' ? 'items-end' : 'items-start'
                  }`}
                >
                  <div
                    className={`max-w-[90%] rounded-xl px-4 py-3 text-sm leading-relaxed ${
                      msg.role === 'citizen'
                        ? 'bg-blue-700 text-white'
                        : 'border border-slate-200 bg-slate-50 text-slate-800'
                    }`}
                  >
                    <p className="whitespace-pre-wrap">{msg.text}</p>

                    {msg.role === 'assistant' && msg.trace?.abstained && (
                      <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-xs text-amber-900">
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                        <span>
                          Safety Guardrail Triggered: {msg.trace.abstentionReason}
                        </span>
                      </div>
                    )}

                    {msg.role === 'assistant' && (
                      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-200 pt-2.5 text-xs">
                        <button
                          type="button"
                          onClick={() => handlePlayTts(msg)}
                          className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-100"
                        >
                          <Volume2 className="h-3.5 w-3.5 text-blue-700" />
                          {playingAudioId === msg.id ? 'Stop Audio' : 'Listen'}
                        </button>

                        <div className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-slate-600">
                          <Languages className="h-3.5 w-3.5 text-slate-500" />
                          <select
                            aria-label="Translate response"
                            value={msg.language}
                            disabled={translatingId === msg.id}
                            onChange={(e) =>
                              handleTranslateMessage(msg, e.target.value as LanguageCode)
                            }
                            className="bg-transparent text-xs font-medium text-slate-700 focus:outline-none"
                          >
                            {LANGUAGES.map((l) => (
                              <option key={l.code} value={l.code}>
                                {translatingId === msg.id ? 'Translating...' : l.native}
                              </option>
                            ))}
                          </select>
                        </div>

                        <button
                          type="button"
                          disabled={escalatedId === msg.id}
                          onClick={() => handleEscalate(msg)}
                          className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-100 disabled:border-emerald-200 disabled:bg-emerald-50 disabled:text-emerald-800"
                        >
                          <UserCheck className="h-3.5 w-3.5" />
                          {escalatedId === msg.id ? 'Escalated to CSC Desk' : 'Escalate to CSC'}
                        </button>
                      </div>
                    )}
                  </div>

                  {msg.role === 'assistant' &&
                    msg.followUpQuestions &&
                    msg.followUpQuestions.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-2">
                        {msg.followUpQuestions.map((fq, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => sendTextQuery(fq, msg.language)}
                            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 transition-colors hover:border-blue-300 hover:text-blue-700"
                          >
                            {fq}
                          </button>
                        ))}
                      </div>
                    )}
                </div>
              ))
            )}

            {loading && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs font-medium text-slate-700">
                  Running 5-Layer Pipeline: Language Detection → RAG Retrieval → Rule Engine → Grounded Explanation...
                </p>
              </div>
            )}
          </div>

          {errorMsg && (
            <div className="mx-5 mb-3 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
              {errorMsg}
            </div>
          )}

          {/* Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendTextQuery(inputText);
            }}
            className="flex flex-wrap items-center gap-2 border-t border-slate-200 p-4"
          >
            <button
              type="button"
              onClick={recording ? stopVoiceRecording : startVoiceRecording}
              disabled={loading}
              className={`inline-flex h-10 items-center gap-2 rounded-lg px-3.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                recording
                  ? 'bg-red-600 text-white hover:bg-red-700'
                  : 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
              }`}
            >
              {recording ? (
                <>
                  <Square className="h-3.5 w-3.5 fill-current" />
                  {strings.recordStop}
                </>
              ) : (
                <>
                  <Mic className="h-4 w-4 text-blue-700" />
                  {strings.recordStart}
                </>
              )}
            </button>

            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={strings.voicePromptHint}
              className="h-10 min-w-[200px] flex-1 rounded-lg border border-slate-300 px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none"
            />

            <button
              type="submit"
              disabled={loading || !inputText.trim()}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-blue-700 px-4 text-xs font-semibold text-white whitespace-nowrap transition-colors hover:bg-blue-800 disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
              {strings.sendLabel}
            </button>
          </form>
        </section>

        {/* Right: Live Explainability & 5-Layer Trace */}
        <aside className="flex flex-col rounded-xl border border-slate-200 bg-white lg:col-span-5">
          <div className="border-b border-slate-200 px-5 py-3.5">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Explainable Eligibility & RAG Trace
            </h2>
            <p className="text-xs text-slate-500">
              Deterministic rules evaluate eligibility; LLM explains verified chunks
            </p>
          </div>

          {!latestTrace ? (
            <div className="flex flex-1 flex-col justify-center p-6 text-center">
              <FileText className="mx-auto h-7 w-7 text-slate-400" />
              <p className="mt-3 text-sm font-medium text-slate-800">
                No Active Evaluation Yet
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">
                Send a voice or text query to inspect detected intent, extracted citizen attributes, retrieved scheme clauses, and rule-by-rule verification.
              </p>
            </div>
          ) : (
            <div className="flex-1 divide-y divide-slate-200 overflow-y-auto" style={{ maxHeight: '640px' }}>
              {/* Layer 2: NLU Extraction */}
              <div className="p-5">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span className="font-semibold text-slate-900">
                    01. Language & Entity Extraction
                  </span>
                  <span className="font-mono tabular-nums">
                    {latestTrace.responseTimeMs} ms
                  </span>
                </div>
                <div className="mt-2.5 grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-lg bg-slate-50 p-2.5">
                    <span className="text-slate-500">Detected Language</span>
                    <p className="mt-0.5 font-medium text-slate-900">
                      {latestTrace.detectedLanguageLabel}
                    </p>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-2.5">
                    <span className="text-slate-500">Classified Intent</span>
                    <p className="mt-0.5 font-mono text-slate-900">{latestTrace.intent}</p>
                  </div>
                </div>

                {Object.keys(latestTrace.extractedEntities).length > 0 && (
                  <div className="mt-2.5 rounded-lg border border-slate-200 bg-white p-2.5 text-xs">
                    <span className="text-slate-500">Extracted Attributes</span>
                    <p className="mt-1 font-mono text-slate-800">
                      {Object.entries(latestTrace.extractedEntities)
                        .map(([k, v]) => `${k}: ${String(v)}`)
                        .join(' · ')}
                    </p>
                  </div>
                )}
              </div>

              {/* Layer 4: Deterministic Rule Engine Matches */}
              <div className="p-5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-slate-900">
                    02. Rule-Based Eligibility Results
                  </h3>
                  <span className="font-mono text-xs tabular-nums text-slate-500">
                    {latestTrace.eligibilityEvaluations.length} evaluated
                  </span>
                </div>

                {latestTrace.eligibilityEvaluations.length === 0 ? (
                  <p className="mt-2 text-xs text-slate-500">
                    No scheme rules evaluated (query abstained or unsupported).
                  </p>
                ) : (
                  <div className="mt-3 space-y-3">
                    {latestTrace.eligibilityEvaluations.map((ev) => (
                      <div
                        key={ev.schemeId}
                        className="rounded-lg border border-slate-200 p-3.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-semibold text-slate-900">
                              {ev.localizedName}
                            </p>
                            <p className="mt-0.5 text-xs text-slate-500">
                              {ev.level} · Rule v{ev.ruleVersion} · {ev.verificationStatus}
                            </p>
                          </div>
                          {renderStatusBadge(ev)}
                        </div>

                        {ev.cautionNote && (
                          <p className="mt-2 rounded bg-amber-50 px-2.5 py-1.5 text-xs text-amber-800">
                            {ev.cautionNote}
                          </p>
                        )}

                        <div className="mt-2.5 space-y-1 text-xs">
                          {ev.passedRules.map((r) => (
                            <p key={r.ruleId} className="text-emerald-700">
                              ✓ {r.label} ({r.clauseReference})
                            </p>
                          ))}
                          {ev.failedRules.map((r) => (
                            <p key={r.ruleId} className="text-red-700">
                              ✕ {r.label} — Actual: {String(r.actualValue)}
                            </p>
                          ))}
                          {ev.missingFields.map((r) => (
                            <p key={r.ruleId} className="text-amber-700">
                              ? Missing: {r.field} ({r.label})
                            </p>
                          ))}
                        </div>

                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs">
                          <span className="text-slate-500">
                            Docs: {ev.requiredDocuments.slice(0, 2).join(', ')}
                            {ev.requiredDocuments.length > 2
                              ? ` +${ev.requiredDocuments.length - 2} more`
                              : ''}
                          </span>
                          <a
                            href={ev.officialUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 font-medium text-blue-700 hover:underline"
                          >
                            Official Portal
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Layer 3: Grounded Source Evidence */}
              <div className="p-5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-slate-900">
                    03. Retrieved Official Evidence (RAG)
                  </h3>
                  <span className="font-mono text-xs tabular-nums text-slate-500">
                    {latestTrace.retrievedChunks.length} sources
                  </span>
                </div>
                <div className="mt-2.5 space-y-2.5">
                  {latestTrace.retrievedChunks.map((chunk) => (
                    <div
                      key={chunk.chunkId}
                      className="rounded-lg bg-slate-50 p-3 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2 font-medium text-slate-900">
                        <span>{chunk.schemeName}</span>
                        <span className="font-mono tabular-nums text-slate-500">
                          {Math.round(chunk.relevanceScore * 100)}% match
                        </span>
                      </div>
                      <p className="mt-1 leading-relaxed text-slate-600">{chunk.content}</p>
                      <p className="mt-1.5 text-slate-500">
                        {chunk.sectionTitle} · {chunk.clauseReference}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};
