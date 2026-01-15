'use client';

import {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
  type FormEvent,
  type ChangeEvent,
} from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import {
  type Language,
  UI_TEXTS,
  SLIDE_TITLES_BY_LANGUAGE,
  SLIDE_MINIMUM_CHECKLISTS,
} from '@/lib/constants';
import type { MissingCode } from '@/lib/schemas';

import type { SessionState, ProcessInfo, ChecklistItem, SlideTitle } from './types';
import {
  LoadingSpinner,
  SlideNavigation,
  SectionNavigation,
  QuestionAnswerForm,
  DoneView,
  AISidebarPanel,
} from './components';
import type { ValidationResult } from '@/lib/schemas';

// ============================================================================
// CHECKLIST MAPPINGS
// ============================================================================

const CHECKLIST_MAPPINGS: Record<number, ChecklistItem[]> = {
  1: [
    { label: SLIDE_MINIMUM_CHECKLISTS[1][0], missingCodes: ['TARGET_GROUP_MISSING'] },
    { label: SLIDE_MINIMUM_CHECKLISTS[1][1], missingCodes: ['PROMISE_MISSING'] },
    { label: SLIDE_MINIMUM_CHECKLISTS[1][2], missingCodes: ['WHY_NOW_MISSING'] },
  ],
  2: [
    { label: SLIDE_MINIMUM_CHECKLISTS[2][0], missingCodes: ['PROBLEM_NOT_CONCRETE'] },
    { label: SLIDE_MINIMUM_CHECKLISTS[2][1], missingCodes: ['TARGET_GROUP_MISSING'] },
    { label: SLIDE_MINIMUM_CHECKLISTS[2][2], missingCodes: ['EVIDENCE_MISSING'] },
  ],
  3: [
    { label: SLIDE_MINIMUM_CHECKLISTS[3][0], missingCodes: ['PROCESS_STEP_MISSING'] },
    { label: SLIDE_MINIMUM_CHECKLISTS[3][1], missingCodes: ['BEFORE_STATE_MISSING'] },
    { label: SLIDE_MINIMUM_CHECKLISTS[3][2], missingCodes: ['BASELINE_MISSING', 'METRIC_MISSING'] },
  ],
  4: [
    { label: SLIDE_MINIMUM_CHECKLISTS[4][0], missingCodes: ['CHANGE_NOT_DESCRIBED', 'SCOPE_UNCLEAR'] },
    { label: SLIDE_MINIMUM_CHECKLISTS[4][1], missingCodes: ['CHANGE_NOT_DESCRIBED'] },
    { label: SLIDE_MINIMUM_CHECKLISTS[4][2], missingCodes: ['CHANGE_NOT_DESCRIBED'] },
    { label: SLIDE_MINIMUM_CHECKLISTS[4][3], missingCodes: ['OWNER_MISSING'] },
  ],
  5: [
    { label: SLIDE_MINIMUM_CHECKLISTS[5][0], missingCodes: ['SCOPE_UNCLEAR'] },
    { label: SLIDE_MINIMUM_CHECKLISTS[5][1], missingCodes: ['USER_FLOW_MISSING'] },
    { label: SLIDE_MINIMUM_CHECKLISTS[5][2], missingCodes: ['MVP_MISSING'] },
  ],
  6: [
    { label: SLIDE_MINIMUM_CHECKLISTS[6][0], missingCodes: ['IMPACT_CHAIN_BROKEN'] },
    { label: SLIDE_MINIMUM_CHECKLISTS[6][1], missingCodes: ['IMPACT_CHAIN_BROKEN'] },
    { label: SLIDE_MINIMUM_CHECKLISTS[6][2], missingCodes: ['IMPACT_CHAIN_BROKEN'] },
    { label: SLIDE_MINIMUM_CHECKLISTS[6][3], missingCodes: ['METRIC_MISSING'] },
    { label: SLIDE_MINIMUM_CHECKLISTS[6][4], missingCodes: ['TARGET_MISSING'] },
  ],
  7: [
    { label: SLIDE_MINIMUM_CHECKLISTS[7][0], missingCodes: ['BENEFITS_MISSING'] },
    { label: SLIDE_MINIMUM_CHECKLISTS[7][1], missingCodes: ['COSTS_MISSING'] },
    { label: SLIDE_MINIMUM_CHECKLISTS[7][2], missingCodes: ['ASSUMPTIONS_MISSING'] },
  ],
  8: [
    { label: SLIDE_MINIMUM_CHECKLISTS[8][0], missingCodes: ['PLAN_0_30_MISSING'] },
    { label: SLIDE_MINIMUM_CHECKLISTS[8][1], missingCodes: ['PLAN_30_90_MISSING'] },
    { label: SLIDE_MINIMUM_CHECKLISTS[8][2], missingCodes: ['OWNER_MISSING'] },
  ],
  9: [
    { label: SLIDE_MINIMUM_CHECKLISTS[9][0], missingCodes: ['SCALING_LOGIC_MISSING'] },
    { label: SLIDE_MINIMUM_CHECKLISTS[9][1], missingCodes: ['SCALING_LOGIC_MISSING'] },
    { label: SLIDE_MINIMUM_CHECKLISTS[9][2], missingCodes: ['SHARED_CAPABILITIES_MISSING'] },
  ],
  10: [
    { label: SLIDE_MINIMUM_CHECKLISTS[10][0], missingCodes: ['RISKS_MISSING'] },
    { label: SLIDE_MINIMUM_CHECKLISTS[10][1], missingCodes: ['NEXT_ASK_MISSING'] },
    { label: SLIDE_MINIMUM_CHECKLISTS[10][2], missingCodes: ['NEXT_ASK_MISSING'] },
  ],
};

// ============================================================================
// PROPS
// ============================================================================

interface SessionSparringClientProps {
  sessionId: string;
  initialToken?: string;
  initialLang: Language;
}

// ============================================================================
// MAIN COMPONENT
// ============================================================================

const SessionSparringClient = ({
  sessionId,
  initialToken,
  initialLang,
}: SessionSparringClientProps) => {
  const router = useRouter();
  const [lang] = useState<Language>(initialLang);
  const [token, setToken] = useState<string | null>(initialToken || null);
  const [session, setSession] = useState<SessionState | null>(null);
  const [answer, setAnswer] = useState('');
  const slideAnswersRef = useRef<Record<number, string>>({});
  const slideValidationsRef = useRef<Record<number, ValidationResult | null>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [isNavigating, setIsNavigating] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isFillingWithAI, setIsFillingWithAI] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastStatus, setLastStatus] = useState<'revise' | 'advanced' | 'done' | null>(null);
  const [processInfo, setProcessInfo] = useState<ProcessInfo | null>(null);
  
  // Done state specific
  const [showLeadForm, setShowLeadForm] = useState(false);
  const [leadCaptured, setLeadCaptured] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  const t = UI_TEXTS[lang];
  const slideAnswersStorageKey = useMemo(() => `session_slide_answers_${sessionId}`, [sessionId]);
  const slideValidationsStorageKey = useMemo(
    () => `session_slide_validations_${sessionId}`,
    [sessionId]
  );

  const persistSlideAnswersToStorage = useCallback(() => {
    try {
      localStorage.setItem(slideAnswersStorageKey, JSON.stringify(slideAnswersRef.current));
    } catch {
      // Ignore storage errors (private mode / quota)
    }
  }, [slideAnswersStorageKey]);

  const loadSlideAnswersFromStorage = useCallback(() => {
    try {
      const raw = localStorage.getItem(slideAnswersStorageKey);
      if (!raw) return;
      const parsed = JSON.parse(raw) as unknown;
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return;

      const next: Record<number, string> = {};
      for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
        const numericKey = Number(key);
        if (!Number.isFinite(numericKey)) continue;
        if (typeof value !== 'string') continue;
        next[numericKey] = value;
      }

      slideAnswersRef.current = next;
    } catch {
      // Ignore malformed storage
    }
  }, [slideAnswersStorageKey]);

  const persistSlideValidationsToStorage = useCallback(() => {
    try {
      localStorage.setItem(slideValidationsStorageKey, JSON.stringify(slideValidationsRef.current));
    } catch {
      // Ignore storage errors (private mode / quota)
    }
  }, [slideValidationsStorageKey]);

  const loadSlideValidationsFromStorage = useCallback(() => {
    try {
      const raw = localStorage.getItem(slideValidationsStorageKey);
      if (!raw) return;
      const parsed = JSON.parse(raw) as unknown;
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return;

      const next: Record<number, ValidationResult | null> = {};
      for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
        const numericKey = Number(key);
        if (!Number.isFinite(numericKey)) continue;
        // We keep it permissive: either null or an object-shaped validation
        if (value === null) {
          next[numericKey] = null;
          continue;
        }
        if (typeof value !== 'object' || value === null || Array.isArray(value)) continue;
        next[numericKey] = value as ValidationResult;
      }

      slideValidationsRef.current = next;
    } catch {
      // Ignore malformed storage
    }
  }, [slideValidationsStorageKey]);

  const saveDraftForSlide = useCallback(
    (slideIndex: number, nextDraft: string) => {
      if (!Number.isFinite(slideIndex)) return;
      slideAnswersRef.current = {
        ...slideAnswersRef.current,
        [slideIndex]: nextDraft,
      };
      persistSlideAnswersToStorage();
    },
    [persistSlideAnswersToStorage]
  );

  const getDraftForSlide = useCallback((slideIndex: number): string => {
    return slideAnswersRef.current[slideIndex] ?? '';
  }, []);

  const saveValidationForSlide = useCallback(
    (slideIndex: number, nextValidation: ValidationResult | null) => {
      if (!Number.isFinite(slideIndex)) return;
      slideValidationsRef.current = {
        ...slideValidationsRef.current,
        [slideIndex]: nextValidation,
      };
      persistSlideValidationsToStorage();
    },
    [persistSlideValidationsToStorage]
  );

  const getValidationForSlide = useCallback((slideIndex: number): ValidationResult | null => {
    return slideValidationsRef.current[slideIndex] ?? null;
  }, []);

  // ========================================================================
  // TOKEN MANAGEMENT
  // ========================================================================

  useEffect(() => {
    const storageKey = `session_token_${sessionId}`;
    
    if (initialToken) {
      localStorage.setItem(storageKey, initialToken);
      setToken(initialToken);
    } else {
      const storedToken = localStorage.getItem(storageKey);
      if (storedToken) {
        setToken(storedToken);
      }
    }
  }, [sessionId, initialToken]);

  // Load any persisted drafts (per slide) on mount / session change
  useEffect(() => {
    loadSlideAnswersFromStorage();
    loadSlideValidationsFromStorage();
  }, [loadSlideAnswersFromStorage]);

  // ========================================================================
  // SESSION FETCHING
  // ========================================================================

  const fetchSession = useCallback(async () => {
    if (!token) {
      setError('Missing session token');
      setIsLoading(false);
      return;
    }

    try {
      const response = await fetch(`/api/sessions/${sessionId}`, {
        headers: {
          'x-session-token': token,
          'x-lang': lang,
        },
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to load session');
      }

      const data = await response.json();
      setSession(data);
      setLeadCaptured(Boolean(data.lead_captured));
      setProcessInfo(null);
      setError(null);

      // Cache validation for this slide (if any) so it survives navigation
      if (data?.slide_index && data?.last_validation) {
        saveValidationForSlide(data.slide_index, data.last_validation);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setIsLoading(false);
    }
  }, [sessionId, token, lang]);

  useEffect(() => {
    if (token) {
      fetchSession();
    }
  }, [token, fetchSession]);

  // Restore the draft when slide changes (navigation, load, save/advance)
  useEffect(() => {
    if (!session) return;
    setAnswer(getDraftForSlide(session.slide_index));
  }, [session?.slide_index, getDraftForSlide, session]);

  // ========================================================================
  // NAVIGATION HANDLER
  // ========================================================================

  const handleNavigateToSlide = useCallback(
    async (slideIndex: number) => {
      if (!token || !session) return;

      // Don't navigate if already on this slide
      if (slideIndex === session.slide_index) return;

      // Persist current draft before leaving the slide
      saveDraftForSlide(session.slide_index, answer);
      saveValidationForSlide(session.slide_index, session.last_validation);

      setIsNavigating(true);
      setError(null);

      try {
        const response = await fetch(`/api/sessions/${sessionId}/navigate`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-session-token': token,
            'x-lang': lang,
          },
          body: JSON.stringify({ target_slide_index: slideIndex }),
        });

        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.error || 'Failed to navigate');
        }

        const data = await response.json();
        setSession((prev) =>
          prev
            ? {
                ...prev,
                slide_index: data.slide_index,
                slide_iter: data.slide_iter ?? 0,
                current_slide: data.current_slide,
                question: data.question,
                // Restore cached validation for that slide (if any)
                last_validation: getValidationForSlide(slideIndex),
                deck_preview: data.deck_preview ?? prev.deck_preview,
              }
            : null
        );
        setAnswer(getDraftForSlide(slideIndex));
        setProcessInfo(null);
        setLastStatus(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error');
        // On error, refetch to get consistent state
        fetchSession();
      } finally {
        setIsNavigating(false);
      }
    },
    [
      answer,
      fetchSession,
      getDraftForSlide,
      getValidationForSlide,
      lang,
      saveDraftForSlide,
      saveValidationForSlide,
      session,
      sessionId,
      token,
    ]
  );

  // ========================================================================
  // ANSWER SUBMISSION HANDLER
  // ========================================================================

  const handleSubmitAnswer = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!token || !answer.trim() || !session) return;

    // Persist current draft before submit (in case of quick navigation / refresh)
    saveDraftForSlide(session.slide_index, answer);
    saveValidationForSlide(session.slide_index, session.last_validation);

    setIsSubmitting(true);
    setError(null);

    try {
      const response = await fetch(`/api/sessions/${sessionId}/answer`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-session-token': token,
          'x-lang': lang,
        },
        body: JSON.stringify({ answer: answer.trim(), slide_index: session.slide_index }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to submit answer');
      }

      const data = await response.json();
      setLastStatus(data.status);
      setProcessInfo(data.process ?? null);

      if (data.status === 'revise') {
        // Revise: stay on same slide, show focused follow-up question
        setSession((prev) =>
          prev
            ? {
                ...prev,
                slide_iter: data.slide_iter,
                last_validation: data.validation,
                current_slide: data.current_slide,
                question: data.question, // Update to new focused follow-up question
              }
            : null
        );
        saveValidationForSlide(session.slide_index, data.validation);
      } else if (data.status === 'advanced' || data.status === 'saved') {
        // Advanced/Saved: slide completed, move to next slide
        // 'saved' is kept for backward compatibility
        // Save the completed slide's validation
        const completedSlideIndex = data.completed_slide_index ?? session.slide_index;
        saveValidationForSlide(completedSlideIndex, data.validation);

        setSession((prev) =>
          prev
            ? {
                ...prev,
                slide_index: data.slide_index,
                slide_iter: data.slide_iter ?? 0,
                current_slide: data.current_slide,
                question: data.question,
                last_validation: null, // New slide starts fresh
                deck_preview: data.deck_preview,
                deck: prev.deck,
              }
            : null
        );
        // Load draft for the new slide (if any) or clear input
        setAnswer(getDraftForSlide(data.slide_index));
        
        // For backward compat with 'saved', treat it as 'advanced' for UI status
        if (data.status === 'saved') {
          setLastStatus('advanced');
        }
      } else if (data.status === 'done') {
        // Done: all slides completed
        saveValidationForSlide(session.slide_index, data.validation);
        setSession((prev) =>
          prev
            ? {
                ...prev,
                phase: 'done',
                last_validation: data.validation,
                deck: data.deck,
              }
            : null
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAnswerChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
    const nextValue = e.target.value;
    setAnswer(nextValue);
    if (!session) return;
    saveDraftForSlide(session.slide_index, nextValue);
  };

  // ========================================================================
  // FILL WITH AI HANDLER (benchmark answer generation)
  // ========================================================================

  const handleFillWithAI = useCallback(async () => {
    if (!token || !session) return;

    setIsFillingWithAI(true);
    setError(null);

    try {
      const response = await fetch(`/api/sessions/${sessionId}/benchmark-answer`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-session-token': token,
          'x-lang': lang,
        },
        body: JSON.stringify({ slide_index: session.slide_index }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to generate AI answer');
      }

      const data = await response.json();
      const aiAnswer = data.answer ?? '';

      // Update the answer state and persist to storage
      setAnswer(aiAnswer);
      saveDraftForSlide(session.slide_index, aiAnswer);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setIsFillingWithAI(false);
    }
  }, [token, session, sessionId, lang, saveDraftForSlide]);

  // ========================================================================
  // OTHER HANDLERS
  // ========================================================================

  const handleStartNew = () => {
    router.push(`/?lang=${lang}`);
  };

  const handleDownloadPdf = async () => {
    if (!token) return;

    // If lead not captured, show form first
    if (!leadCaptured) {
      setShowLeadForm(true);
      return;
    }

    // Download PDF
    setIsDownloading(true);
    try {
      const response = await fetch(`/api/sessions/${sessionId}/pdf`, {
        headers: {
          'x-session-token': token,
        },
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to download PDF');
      }

      // Get filename from Content-Disposition header or use default
      const contentDisposition = response.headers.get('Content-Disposition');
      const filenameMatch = contentDisposition?.match(/filename="(.+)"/);
      const filename = filenameMatch ? filenameMatch[1] : 'deck.pdf';

      // Create blob and trigger download
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setIsDownloading(false);
    }
  };

  const handleLeadCaptureSuccess = () => {
    setLeadCaptured(true);
    setShowLeadForm(false);
    // Automatically trigger PDF download after lead capture
    handleDownloadPdf();
  };

  // ========================================================================
  // LOADING STATE
  // ========================================================================

  if (isLoading) {
    return (
      <div className="min-h-screen bg-sitra-white flex items-center justify-center">
        <div className="flex items-center gap-3 text-sitra-gray-500">
          <LoadingSpinner />
          <span className="text-body">{t.loading}</span>
        </div>
      </div>
    );
  }

  // ========================================================================
  // ERROR STATE
  // ========================================================================

  if (error && !session) {
    return (
      <div className="min-h-screen bg-sitra-white flex items-center justify-center p-6">
        <div className="bg-sitra-blush border border-sitra-rose rounded-card px-6 py-5 max-w-md text-center">
          <p className="text-body text-sitra-gray-700 mb-4">{error}</p>
          <button
            onClick={handleStartNew}
            className="sitra-btn-primary"
            type="button"
          >
            {t.startNew}
          </button>
        </div>
      </div>
    );
  }

  if (!session) return null;

  // ========================================================================
  // DONE STATE - Slideshow + PDF Download
  // ========================================================================

  if (session.phase === 'done' && session.deck) {
    return (
      <DoneView
        deck={session.deck}
        lang={lang}
        slideInputs={session.slide_inputs}
        sessionId={sessionId}
        token={token}
        showLeadForm={showLeadForm}
        onLeadCaptureSuccess={handleLeadCaptureSuccess}
        onLeadCaptureCancel={() => setShowLeadForm(false)}
        onDownloadPdf={handleDownloadPdf}
        onStartNew={handleStartNew}
        isDownloading={isDownloading}
        error={error}
      />
    );
  }

  // ========================================================================
  // GUIDED FLOW STATE
  // ========================================================================

  const missingCodes: MissingCode[] = session.last_validation?.missing ?? [];
  const currentChecklist = CHECKLIST_MAPPINGS[session.slide_index] ?? [];

  // Prepare slides data for horizontal nav
  const slidesData: SlideTitle[] = session.deck_preview.slide_titles?.length
    ? session.deck_preview.slide_titles
    : SLIDE_TITLES_BY_LANGUAGE[lang].map((title, idx) => ({
        index: idx + 1,
        title,
        completed: false,
        current: false,
      }));

  return (
    <main className="min-h-screen bg-sitra-gray-50">
      {/* Header */}
      <header className="bg-sitra-white py-4 px-4 md:px-6 border-b border-sitra-gray-200">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <Image
            src="/sitra-logo.svg"
            alt="Sitra"
            width={80}
            height={28}
            className="h-6 w-auto"
          />
          <span className="sitra-badge sitra-badge-active">
            {session.slide_index}/10
          </span>
        </div>
      </header>

      {/* Horizontal Slide Navigation */}
      <SlideNavigation
        slides={slidesData}
        currentSlideIndex={session.slide_index}
        onNavigate={handleNavigateToSlide}
        disabled={isSubmitting || isNavigating}
      />

      <div className="px-4 md:px-6 py-8">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col lg:flex-row gap-6">
            {/* Main Content Column */}
            <div className="flex-1 max-w-3xl space-y-6">
              {/* Current Slide Header */}
              <header className="animate-fade-in">
                <div className="flex items-center gap-3 mb-3">
                  <span className="sitra-badge sitra-badge-default">
                    {t.currentSlide} {session.slide_index}
                  </span>
                </div>
                <h1 className="text-h1 font-bold text-sitra-black">
                  {session.current_slide.title}
                </h1>
              </header>

              {/* Question & Answer Form */}
              <QuestionAnswerForm
                question={session.question}
                answer={answer}
                onAnswerChange={handleAnswerChange}
                onSubmit={handleSubmitAnswer}
                isSubmitting={isSubmitting}
                isNavigating={isNavigating}
                error={error}
                lang={lang}
                onFillWithAI={handleFillWithAI}
                isFillingWithAI={isFillingWithAI}
              />

              {/* Mobile: AI Sidebar appears below content */}
              <div className="lg:hidden">
                <AISidebarPanel
                  validation={session.last_validation}
                  processInfo={processInfo}
                  currentChecklist={currentChecklist}
                  missingCodes={missingCodes}
                  currentSlide={session.current_slide}
                  lang={lang}
                  showSlideComplete={lastStatus === 'advanced'}
                />
              </div>

              {/* Section Navigation (Previous / Next) */}
              <SectionNavigation
                currentSlideIndex={session.slide_index}
                totalSlides={10}
                onNavigate={handleNavigateToSlide}
                disabled={isSubmitting || isNavigating}
                lang={lang}
              />
            </div>

            {/* Desktop: Floating Sidebar Column */}
            <div className="hidden lg:block w-80 xl:w-96 flex-shrink-0">
              <div className="sticky top-6">
                <AISidebarPanel
                  validation={session.last_validation}
                  processInfo={processInfo}
                  currentChecklist={currentChecklist}
                  missingCodes={missingCodes}
                  currentSlide={session.current_slide}
                  lang={lang}
                  showSlideComplete={lastStatus === 'advanced'}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
};

export default SessionSparringClient;
