'use client';

import {
  useState,
  useEffect,
  useCallback,
  type FormEvent,
  type ChangeEvent,
  type KeyboardEvent,
} from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import {
  type Language,
  UI_TEXTS,
  SLIDE_TITLES_BY_LANGUAGE,
  SLIDE_MINIMUM_CHECKLISTS,
} from '@/lib/constants';
import type { Slide, ValidationResult, Deck, MissingCode } from '@/lib/schemas';

interface SlideTitle {
  index: number;
  title: string;
  completed?: boolean;
  current?: boolean;
}

interface SessionState {
  session_id: string;
  phase: 'guided' | 'done';
  slide_index: number;
  slide_iter?: number;
  current_slide: Slide;
  question: string;
  last_validation: ValidationResult | null;
  slide_states?: unknown;
  deck_preview: {
    meta: {
      title: string;
      one_liner: string;
      target_group: string;
      organisation_name: string;
    };
    gate_tag: string;
    slide_titles: SlideTitle[];
  };
  deck?: Deck;
  lead_captured?: boolean;
}

type ProcessStep = {
  name: 'validate' | 'update' | 'ask' | 'save';
  ms: number;
  status: 'ok' | 'skipped';
};

type ProcessInfo = {
  steps: ProcessStep[];
  rationale: string;
  diff: { before: Slide | null; after: Slide } | null;
};

interface SessionSparringClientProps {
  sessionId: string;
  initialToken?: string;
  initialLang: Language;
}

// ============================================================================
// LEAD CAPTURE FORM COMPONENT
// ============================================================================

interface LeadCaptureFormProps {
  sessionId: string;
  token: string;
  lang: Language;
  onSuccess: () => void;
  onCancel: () => void;
}

const LeadCaptureForm = ({
  sessionId,
  token,
  lang,
  onSuccess,
  onCancel,
}: LeadCaptureFormProps) => {
  const t = UI_TEXTS[lang];
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [organisation, setOrganisation] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const response = await fetch(`/api/sessions/${sessionId}/lead`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-session-token': token,
        },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          organisation: organisation.trim(),
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to submit details');
      }

      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 animate-fade-in">
      <div 
        className="bg-white rounded-card p-8 max-w-md w-full shadow-2xl animate-slide-up"
        role="dialog"
        aria-modal="true"
        aria-labelledby="lead-form-title"
      >
        <h2 id="lead-form-title" className="text-h2 font-bold text-sitra-black mb-2">
          {t.downloadPdf}
        </h2>
        <p className="text-body text-sitra-gray-500 mb-6">
          {t.enterDetailsToDownload}
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Name */}
          <div>
            <label
              htmlFor="contact-name"
              className="block text-small font-medium text-sitra-gray-600 mb-1"
            >
              {t.contactName} *
            </label>
            <input
              id="contact-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              minLength={2}
              className="sitra-input"
              placeholder={t.namePlaceholder}
              disabled={isSubmitting}
              autoFocus
            />
          </div>

          {/* Email */}
          <div>
            <label
              htmlFor="contact-email"
              className="block text-small font-medium text-sitra-gray-600 mb-1"
            >
              {t.contactEmail} *
            </label>
            <input
              id="contact-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="sitra-input"
              placeholder={t.emailPlaceholder}
              disabled={isSubmitting}
            />
          </div>

          {/* Phone */}
          <div>
            <label
              htmlFor="contact-phone"
              className="block text-small font-medium text-sitra-gray-600 mb-1"
            >
              {t.contactPhone} *
            </label>
            <input
              id="contact-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
              className="sitra-input"
              placeholder={t.phonePlaceholder}
              disabled={isSubmitting}
            />
          </div>

          {/* Organisation */}
          <div>
            <label
              htmlFor="contact-organisation"
              className="block text-small font-medium text-sitra-gray-600 mb-1"
            >
              {t.contactOrganisation} *
            </label>
            <input
              id="contact-organisation"
              type="text"
              value={organisation}
              onChange={(e) => setOrganisation(e.target.value)}
              required
              minLength={2}
              className="sitra-input"
              placeholder={t.organisationPlaceholder}
              disabled={isSubmitting}
            />
          </div>

          {error && (
            <div
              className="bg-sitra-blush border border-sitra-rose rounded-input px-4 py-3 text-sitra-gray-700 text-small"
              role="alert"
            >
              {error}
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onCancel}
              className="flex-1 sitra-btn-secondary py-3"
              disabled={isSubmitting}
            >
              {lang === 'fi' ? 'Peruuta' : 'Avbryt'}
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !name.trim() || !email.trim() || !phone.trim() || !organisation.trim()}
              className="flex-1 sitra-btn-primary py-3"
              aria-busy={isSubmitting}
            >
              {isSubmitting ? (
                <span className="flex items-center justify-center gap-2">
                  <svg
                    className="animate-spin h-5 w-5"
                    viewBox="0 0 24 24"
                    fill="none"
                    aria-hidden="true"
                  >
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  {t.submittingDetails}
                </span>
              ) : (
                t.submitDetails
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ============================================================================
// DECK SLIDESHOW COMPONENT
// ============================================================================

interface DeckSlideshowProps {
  deck: Deck;
  lang: Language;
}

const DeckSlideshow = ({ deck, lang }: DeckSlideshowProps) => {
  const t = UI_TEXTS[lang];
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0); // 0 = title slide, 1-10 = content slides
  const totalSlides = deck.slides.length + 1; // +1 for title slide

  const handlePrevious = useCallback(() => {
    setCurrentSlideIndex((prev) => Math.max(0, prev - 1));
  }, []);

  const handleNext = useCallback(() => {
    setCurrentSlideIndex((prev) => Math.min(totalSlides - 1, prev + 1));
  }, [totalSlides]);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent<HTMLDivElement>) => {
      if (e.key === 'ArrowLeft') {
        handlePrevious();
      } else if (e.key === 'ArrowRight') {
        handleNext();
      }
    },
    [handlePrevious, handleNext]
  );

  const currentSlide = currentSlideIndex === 0 ? null : deck.slides[currentSlideIndex - 1];

  return (
    <div
      className="outline-none"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      role="region"
      aria-label="Deck slideshow"
    >
      {/* Slide Container (16:9 aspect ratio) */}
      <div className="relative w-full" style={{ paddingBottom: '56.25%' }}>
        <div className="absolute inset-0 rounded-card overflow-hidden shadow-lg border border-sitra-gray-200">
          {/* Title Slide */}
          {currentSlideIndex === 0 && (
            <div className="w-full h-full bg-sitra-black p-8 md:p-12 flex flex-col justify-center animate-fade-in">
              <h2 className="text-h1 md:text-display font-bold text-white mb-4 md:mb-6">
                {deck.meta.title}
              </h2>
              <p className="text-body md:text-h3 text-sitra-gray-300 mb-8 md:mb-12 leading-relaxed">
                {deck.meta.one_liner}
              </p>
              <div className="text-small md:text-body text-sitra-gray-500">
                <p>{deck.meta.organisation_name} • {deck.meta.target_group}</p>
                <p className="mt-2">{deck.gate_tag}</p>
              </div>
            </div>
          )}

          {/* Content Slides */}
          {currentSlide && (
            <div className="w-full h-full bg-white p-6 md:p-10 flex flex-col animate-fade-in">
              {/* Header */}
              <div className="flex justify-between items-start mb-4 md:mb-6 pb-3 md:pb-4 border-b border-sitra-gray-200">
                <h2 className="text-h2 md:text-h1 font-bold text-sitra-black flex-1 mr-4">
                  {currentSlide.title}
                </h2>
                <span className="sitra-badge sitra-badge-default text-caption md:text-small shrink-0">
                  {currentSlide.index}/10
                </span>
              </div>

              {/* Content */}
              <div className="flex-1 flex flex-col min-h-0 overflow-auto">
                {/* Core */}
                <div className="mb-4 md:mb-6">
                  <span className="text-caption md:text-small font-semibold text-sitra-gray-500 uppercase tracking-wider">
                    {t.core}
                  </span>
                  <p className="text-body md:text-h3 text-sitra-black mt-1 md:mt-2 leading-relaxed">
                    {currentSlide.core}
                  </p>
                </div>

                {/* Bullets */}
                {currentSlide.bullets.length > 0 && (
                  <ul className="space-y-2 md:space-y-3 mb-4 md:mb-6">
                    {currentSlide.bullets.map((bullet, idx) => (
                      <li key={idx} className="flex items-start gap-3">
                        <span className="text-sitra-black mt-1" aria-hidden="true">•</span>
                        <span className="text-small md:text-body text-sitra-gray-700">{bullet}</span>
                      </li>
                    ))}
                  </ul>
                )}

                {/* Metric */}
                <div className="mt-auto bg-sitra-gray-50 rounded-input p-4 md:p-5">
                  <span className="text-caption md:text-small font-semibold text-sitra-gray-500 uppercase tracking-wider">
                    {t.keyMetric}
                  </span>
                  <p className="text-body md:text-h3 font-semibold text-sitra-black mt-1">
                    {currentSlide.metric.name}
                  </p>
                  <div className="flex flex-wrap gap-x-6 gap-y-2 mt-3 text-caption md:text-small">
                    <div>
                      <span className="text-sitra-gray-500">{t.baseline}:</span>{' '}
                      <span className="font-medium text-sitra-gray-700">{currentSlide.metric.baseline}</span>
                    </div>
                    <div>
                      <span className="text-sitra-gray-500">{t.target}:</span>{' '}
                      <span className="font-medium text-sitra-gray-700">{currentSlide.metric.target}</span>
                    </div>
                    <div>
                      <span className="text-sitra-gray-500">{t.timeHorizon}:</span>{' '}
                      <span className="font-medium text-sitra-gray-700">{currentSlide.metric.time_horizon}</span>
                    </div>
                    <div>
                      <span className="text-sitra-gray-500">{t.confidence}:</span>{' '}
                      <span className="font-medium text-sitra-gray-700">{currentSlide.metric.confidence}</span>
                    </div>
                  </div>
                </div>

                {/* Notes */}
                {currentSlide.notes && (
                  <div className="mt-4 pt-3 border-t border-sitra-gray-200">
                    <span className="text-caption text-sitra-gray-500">{t.notes}:</span>{' '}
                    <span className="text-caption text-sitra-gray-500 italic">{currentSlide.notes}</span>
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="pt-3 md:pt-4 mt-auto border-t border-sitra-gray-200 flex justify-between items-center">
                <span className="text-caption md:text-small text-sitra-gray-500">{deck.meta.organisation_name}</span>
                <span className="sitra-badge sitra-badge-info text-caption">{deck.gate_tag}</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Navigation Controls */}
      <div className="flex items-center justify-between mt-6">
        <button
          type="button"
          onClick={handlePrevious}
          disabled={currentSlideIndex === 0}
          className="sitra-btn-secondary py-2 px-4 disabled:opacity-40 disabled:cursor-not-allowed"
          aria-label={t.previousSlide}
        >
          <span className="flex items-center gap-2">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            {t.previousSlide}
          </span>
        </button>

        {/* Slide Indicators */}
        <div className="flex items-center gap-2">
          <span className="text-body font-semibold text-sitra-black">
            {currentSlideIndex + 1}
          </span>
          <span className="text-body text-sitra-gray-500">{t.slideOf}</span>
          <span className="text-body font-semibold text-sitra-black">
            {totalSlides}
          </span>
        </div>

        <button
          type="button"
          onClick={handleNext}
          disabled={currentSlideIndex === totalSlides - 1}
          className="sitra-btn-secondary py-2 px-4 disabled:opacity-40 disabled:cursor-not-allowed"
          aria-label={t.nextSlide}
        >
          <span className="flex items-center gap-2">
            {t.nextSlide}
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </span>
        </button>
      </div>

      {/* Slide Thumbnail Strip */}
      <div className="flex gap-2 mt-4 overflow-x-auto pb-2">
        {/* Title slide thumbnail */}
        <button
          type="button"
          onClick={() => setCurrentSlideIndex(0)}
          className={`shrink-0 w-16 h-9 rounded border-2 transition-all ${
            currentSlideIndex === 0
              ? 'border-sitra-black bg-sitra-black'
              : 'border-sitra-gray-300 bg-sitra-gray-700 hover:border-sitra-gray-500'
          }`}
          aria-label="Title slide"
          aria-current={currentSlideIndex === 0 ? 'true' : undefined}
        >
          <span className="text-white text-caption font-medium">T</span>
        </button>
        {/* Content slide thumbnails */}
        {deck.slides.map((slide, idx) => (
          <button
            key={slide.index}
            type="button"
            onClick={() => setCurrentSlideIndex(idx + 1)}
            className={`shrink-0 w-16 h-9 rounded border-2 transition-all ${
              currentSlideIndex === idx + 1
                ? 'border-sitra-black bg-sitra-gray-100'
                : 'border-sitra-gray-200 bg-white hover:border-sitra-gray-400'
            }`}
            aria-label={`Slide ${slide.index}: ${slide.title}`}
            aria-current={currentSlideIndex === idx + 1 ? 'true' : undefined}
          >
            <span className="text-sitra-gray-700 text-caption font-medium">{slide.index}</span>
          </button>
        ))}
      </div>
    </div>
  );
};

// ============================================================================
// MAIN SESSION SPARRING CLIENT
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
  const [isLoading, setIsLoading] = useState(true);
  const [isNavigating, setIsNavigating] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastStatus, setLastStatus] = useState<'revise' | 'advanced' | 'done' | null>(null);
  const [processInfo, setProcessInfo] = useState<ProcessInfo | null>(null);
  
  // Done state specific
  const [showLeadForm, setShowLeadForm] = useState(false);
  const [leadCaptured, setLeadCaptured] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  const t = UI_TEXTS[lang];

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

  const handleNavigateToSlide = useCallback(
    async (slideIndex: number) => {
      if (!token || !session) return;
      if (!Number.isInteger(slideIndex) || slideIndex < 1 || slideIndex > 10) return;
      if (slideIndex === session.slide_index) return; // Already on this slide
      setProcessInfo(null);

      // Optimistic UI update - immediately update the visible slide
      const targetSlide = session.deck?.slides.find((s: { index: number }) => s.index === slideIndex);
      if (targetSlide) {
        setSession((prev) =>
          prev
            ? {
                ...prev,
                slide_index: slideIndex,
                current_slide: targetSlide,
                // Clear validation for new slide
                last_validation: null,
              }
            : null
        );
        setAnswer('');
        setLastStatus(null);
      }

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
          body: JSON.stringify({ slide_index: slideIndex }),
        });

        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.error || 'Failed to navigate');
        }

        const data = await response.json();
        // Update with full server response (includes question, etc.)
        setSession(data);
        setAnswer('');
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error');
        // Revert optimistic update on error
        fetchSession();
      } finally {
        setIsNavigating(false);
      }
    },
    [lang, sessionId, token, session, fetchSession]
  );

  const handleSubmitAnswer = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!token || !answer.trim() || !session) return;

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
        setSession((prev) =>
          prev
            ? {
                ...prev,
                slide_iter: data.slide_iter,
                last_validation: data.validation,
                current_slide: data.current_slide,
              }
            : null
        );
      } else if (data.status === 'saved') {
        setSession((prev) =>
          prev
            ? {
                ...prev,
                slide_index: data.slide_index,
                slide_iter: data.slide_iter ?? 0,
                current_slide: data.current_slide,
                question: data.question,
                last_validation: data.validation,
                deck_preview: data.deck_preview,
                deck: prev.deck,
              }
            : null
        );
        setAnswer('');
      } else if (data.status === 'done') {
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
        setAnswer('');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAnswerChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
    setAnswer(e.target.value);
  };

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

  // Loading state
  if (isLoading) {
    return (
      <div className="min-h-screen bg-sitra-white flex items-center justify-center">
        <div className="flex items-center gap-3 text-sitra-gray-500">
          <svg
            className="animate-spin h-5 w-5"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            />
          </svg>
          <span className="text-body">{t.loading}</span>
        </div>
      </div>
    );
  }

  // Error state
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
      <main className="min-h-screen bg-sitra-gray-50">
        {/* Lead Capture Modal */}
        {showLeadForm && token && (
          <LeadCaptureForm
            sessionId={sessionId}
            token={token}
            lang={lang}
            onSuccess={handleLeadCaptureSuccess}
            onCancel={() => setShowLeadForm(false)}
          />
        )}

        {/* Header */}
        <header className="bg-sitra-white py-4 px-6 border-b border-sitra-gray-200">
          <div className="max-w-5xl mx-auto flex items-center justify-between">
            <Image
              src="/sitra-logo.svg"
              alt="Sitra"
              width={80}
              height={28}
              className="h-6 w-auto"
            />
            <span className="sitra-badge sitra-badge-success">
              {t.deckComplete}
            </span>
          </div>
        </header>

        <div className="px-4 md:px-6 py-8 md:py-12">
          <div className="max-w-5xl mx-auto">
            {/* Title Section */}
            <div className="text-center mb-8 animate-fade-in">
              <h1 className="text-h1 md:text-display font-bold text-sitra-black mb-3">
                {session.deck.meta.title}
              </h1>
              <p className="text-body text-sitra-gray-500">
                {session.deck.meta.one_liner}
              </p>
            </div>

            {/* Slideshow */}
            <div className="animate-slide-up mb-8">
              <DeckSlideshow deck={session.deck} lang={lang} />
            </div>

            {/* Error Display */}
            {error && (
              <div
                className="bg-sitra-blush border border-sitra-rose rounded-input px-4 py-3 text-sitra-gray-700 text-small mb-6 max-w-md mx-auto"
                role="alert"
              >
                {error}
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mt-8 animate-fade-in">
              <button
                onClick={handleDownloadPdf}
                disabled={isDownloading}
                className="sitra-btn-primary py-3 px-8 min-w-[200px]"
                type="button"
                aria-busy={isDownloading}
              >
                {isDownloading ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg
                      className="animate-spin h-5 w-5"
                      viewBox="0 0 24 24"
                      fill="none"
                      aria-hidden="true"
                    >
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    {t.downloading}
                  </span>
                ) : (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    {t.downloadPdf}
                  </span>
                )}
              </button>

              <button
                onClick={handleStartNew}
                className="sitra-btn-secondary py-3 px-8 min-w-[200px]"
                type="button"
              >
                {t.startNew}
              </button>
            </div>
          </div>
        </div>
      </main>
    );
  }

  // ========================================================================
  // GUIDED FLOW STATE
  // ========================================================================
  const missingCodes: MissingCode[] = session.last_validation?.missing ?? [];

  const checklistMappings: Record<number, { label: string; missingCodes: MissingCode[] }[]> = {
    1: [
      { label: SLIDE_MINIMUM_CHECKLISTS[1][0], missingCodes: ['PROMISE_MISSING'] },
      { label: SLIDE_MINIMUM_CHECKLISTS[1][1], missingCodes: ['TARGET_GROUP_MISSING'] },
      { label: SLIDE_MINIMUM_CHECKLISTS[1][2], missingCodes: ['PROMISE_MISSING'] },
      { label: SLIDE_MINIMUM_CHECKLISTS[1][3], missingCodes: ['WHY_NOW_MISSING'] },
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
      { label: SLIDE_MINIMUM_CHECKLISTS[8][1], missingCodes: ['PLAN_31_60_MISSING'] },
      { label: SLIDE_MINIMUM_CHECKLISTS[8][2], missingCodes: ['PLAN_61_90_MISSING'] },
      { label: SLIDE_MINIMUM_CHECKLISTS[8][3], missingCodes: ['OWNER_MISSING'] },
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

  const currentChecklist = checklistMappings[session.slide_index] ?? [];

  return (
    <main className="min-h-screen bg-sitra-gray-50">
      {/* Header */}
      <header className="bg-sitra-white py-4 px-6 border-b border-sitra-gray-200">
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

      <div className="px-6 py-8">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Sidebar - Slide List */}
          <aside className="lg:col-span-3 animate-fade-in">
            <div className="bg-sitra-white border border-sitra-gray-200 rounded-card p-5 sticky top-6">
              <h2 className="text-small font-medium text-sitra-gray-500 mb-4 uppercase tracking-wide">
                {t.slideList}
              </h2>
              <nav aria-label="Slides">
                <ul className="space-y-1">
                  {(session.deck_preview.slide_titles?.length
                    ? session.deck_preview.slide_titles
                    : SLIDE_TITLES_BY_LANGUAGE[lang].map((title, idx) => ({ index: idx + 1, title, completed: false, current: false }))
                  ).map((slide) => {
                    const slideNum = slide.index;
                    const isCompleted = Boolean(slide.completed);
                    const isCurrent = Boolean(slide.current) || slideNum === session.slide_index;

                    return (
                      <li key={slideNum}>
                        <button
                          type="button"
                          onClick={() => handleNavigateToSlide(slideNum)}
                          disabled={isSubmitting || isNavigating}
                          className={`w-full text-left flex items-center gap-3 px-3 py-2.5 rounded-button text-small transition-colors focus:outline-none focus:ring-2 focus:ring-sitra-black focus:ring-offset-2 focus:ring-offset-sitra-white ${
                            isCurrent
                              ? 'bg-sitra-black text-white'
                              : isCompleted
                              ? 'bg-sitra-sage text-sitra-gray-700 hover:bg-sitra-sage/80'
                              : 'text-sitra-gray-500 hover:bg-sitra-gray-50'
                          } ${isSubmitting || isNavigating ? 'opacity-60 cursor-not-allowed' : ''}`}
                          aria-label={`Go to slide ${slideNum}: ${slide.title}`}
                        >
                          <span
                            className={`w-6 h-6 flex items-center justify-center rounded-full text-caption font-medium ${
                              isCurrent
                                ? 'bg-white text-sitra-black'
                                : isCompleted
                                ? 'bg-sitra-gray-700 text-white'
                                : 'bg-sitra-gray-200 text-sitra-gray-700'
                            }`}
                            aria-hidden="true"
                          >
                            {isCompleted ? '✓' : slideNum}
                          </span>
                          <span className="truncate">{slide.title}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </nav>
            </div>
          </aside>

          {/* Main Content */}
          <div className="lg:col-span-9 space-y-6">
            {/* Current Slide Header */}
            <header className="animate-fade-in">
              <div className="flex items-center gap-3 mb-3">
                <span className="sitra-badge sitra-badge-default">
                  {t.currentSlide} {session.slide_index}
                </span>
                {session.deck_preview.gate_tag && (
                  <span className="sitra-badge sitra-badge-info">
                    {session.deck_preview.gate_tag}
                  </span>
                )}
              </div>
              <h1 className="text-h1 font-bold text-sitra-black">
                {session.current_slide.title}
              </h1>
            </header>

            {/* Validation Panel (if exists) */}
            {session.last_validation && (
              <div
                className={`animate-fade-in rounded-card border p-5 ${
                  session.last_validation.passes_minimum
                    ? 'bg-sitra-sage border-sitra-mint'
                    : 'bg-sitra-sun border-sitra-peach'
                }`}
              >
                <div className="flex flex-wrap items-center gap-3 mb-4">
                  <span
                    className={`sitra-badge ${
                      session.last_validation.grade === 'Excellent'
                        ? 'bg-sitra-gray-800 text-white'
                        : session.last_validation.grade === 'Good'
                        ? 'sitra-badge-success'
                        : 'sitra-badge-warning'
                    }`}
                  >
                    {t.grade}: {session.last_validation.grade}
                  </span>
                  {lastStatus === 'advanced' && (
                    <span className="text-small text-sitra-gray-600 font-medium">
                      {t.slideComplete}
                    </span>
                  )}
                </div>

                {session.last_validation.missing.length > 0 && (
                  <div className="mb-4">
                    <h3 className="text-small font-medium text-sitra-gray-700 mb-2">
                      {t.missing}:
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {session.last_validation.missing.map((code) => (
                        <span
                          key={code}
                          className="px-2 py-1 bg-sitra-blush text-sitra-gray-700 rounded-button text-caption font-mono"
                        >
                          {code}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {session.last_validation.suggestions.length > 0 && (
                  <div className="mb-4">
                    <h3 className="text-small font-medium text-sitra-gray-700 mb-2">
                      {t.suggestions}:
                    </h3>
                    <ul className="list-disc list-inside space-y-1 text-small text-sitra-gray-600">
                      {session.last_validation.suggestions.map((suggestion, idx) => (
                        <li key={idx}>{suggestion}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {!session.last_validation.passes_minimum && session.last_validation.rewrite_prompt && (
                  <div className="mt-4 pt-4 border-t border-sitra-gray-300">
                    <p className="text-small text-sitra-gray-700">
                      <strong>{t.revisePrompt}</strong> {session.last_validation.rewrite_prompt}
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Explanation Artifacts Panel */}
            {processInfo && (
              <details className="bg-sitra-white border border-sitra-gray-200 rounded-card p-5 animate-fade-in">
                <summary className="cursor-pointer text-small font-medium text-sitra-gray-700 focus:outline-none focus:ring-2 focus:ring-sitra-black focus:ring-offset-2 focus:ring-offset-sitra-white rounded-button px-2 py-1 -mx-2 -my-1">
                  {t.howAiWorked}
                </summary>
                <div className="mt-4 space-y-5">
                  {/* Timeline */}
                  <div>
                    <h3 className="text-small font-medium text-sitra-gray-500 mb-2 uppercase tracking-wide">
                      {t.aiTimeline}
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {processInfo.steps.map((step) => {
                        const label =
                          step.name === 'validate'
                            ? t.aiStepValidate
                            : step.name === 'update'
                            ? t.aiStepUpdate
                            : step.name === 'ask'
                            ? t.aiStepAsk
                            : t.aiStepSave;
                        return (
                          <div
                            key={step.name}
                            className={`flex items-center justify-between rounded-input border px-3 py-2 text-small ${
                              step.status === 'ok'
                                ? 'border-sitra-gray-200 bg-sitra-gray-50'
                                : 'border-sitra-gray-200 bg-white opacity-60'
                            }`}
                          >
                            <span className="text-sitra-gray-700">{label}</span>
                            <span className="text-sitra-gray-500 font-mono">
                              {step.status === 'ok' ? `${step.ms}ms` : '—'}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Checklist */}
                  {session.last_validation && (
                    <div>
                      <h3 className="text-small font-medium text-sitra-gray-500 mb-2 uppercase tracking-wide">
                        {t.aiChecklist}
                      </h3>
                      <ul className="space-y-2">
                        {currentChecklist.map((item, idx) => {
                          const isMissing = item.missingCodes.some((code) => missingCodes.includes(code));
                          const isOk = !isMissing;
                          return (
                            <li key={idx} className="flex items-start gap-3 text-small">
                              <span
                                className={`mt-0.5 w-5 h-5 rounded-full flex items-center justify-center text-caption font-bold ${
                                  isOk ? 'bg-sitra-sage text-sitra-gray-700' : 'bg-sitra-blush text-sitra-gray-700'
                                }`}
                                aria-hidden="true"
                              >
                                {isOk ? '✓' : '!'}
                              </span>
                              <span className="text-sitra-gray-700">{item.label}</span>
                            </li>
                          );
                        })}
                      </ul>
                      {missingCodes.length > 0 && (
                        <div className="mt-3 text-caption text-sitra-gray-500">
                          <span className="font-medium">{t.missing}:</span> {missingCodes.join(', ')}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Rationale */}
                  <div>
                    <h3 className="text-small font-medium text-sitra-gray-500 mb-2 uppercase tracking-wide">
                      {t.aiRationale}
                    </h3>
                    <p className="text-small text-sitra-gray-700 leading-relaxed">
                      {processInfo.rationale}
                    </p>
                  </div>

                  {/* Diff */}
                  {processInfo.diff && (
                    <div>
                      <h3 className="text-small font-medium text-sitra-gray-500 mb-2 uppercase tracking-wide">
                        {t.aiDiff}
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="rounded-card border border-sitra-gray-200 bg-white p-4">
                          <div className="text-caption font-semibold text-sitra-gray-500 mb-2 uppercase tracking-wide">
                            {t.aiBefore}
                          </div>
                          {processInfo.diff.before ? (
                            <div className="space-y-3 text-small">
                              <div>
                                <div className="text-caption text-sitra-gray-500 mb-1">{t.core}</div>
                                <div className="text-sitra-gray-700">{processInfo.diff.before.core}</div>
                              </div>
                              <div>
                                <div className="text-caption text-sitra-gray-500 mb-1">Bullets</div>
                                <ul className="list-disc list-inside text-sitra-gray-700">
                                  {processInfo.diff.before.bullets.map((b, i) => (
                                    <li key={i}>{b}</li>
                                  ))}
                                </ul>
                              </div>
                              <div>
                                <div className="text-caption text-sitra-gray-500 mb-1">{t.keyMetric}</div>
                                <div className="text-sitra-gray-700">
                                  {processInfo.diff.before.metric.name} ({processInfo.diff.before.metric.confidence})
                                </div>
                              </div>
                            </div>
                          ) : (
                            <div className="text-small text-sitra-gray-500">—</div>
                          )}
                        </div>
                        <div className="rounded-card border border-sitra-gray-200 bg-sitra-gray-50 p-4">
                          <div className="text-caption font-semibold text-sitra-gray-500 mb-2 uppercase tracking-wide">
                            {t.aiAfter}
                          </div>
                          <div className="space-y-3 text-small">
                            <div>
                              <div className="text-caption text-sitra-gray-500 mb-1">{t.core}</div>
                              <div className="text-sitra-gray-700">{processInfo.diff.after.core}</div>
                            </div>
                            <div>
                              <div className="text-caption text-sitra-gray-500 mb-1">Bullets</div>
                              <ul className="list-disc list-inside text-sitra-gray-700">
                                {processInfo.diff.after.bullets.map((b, i) => (
                                  <li key={i}>{b}</li>
                                ))}
                              </ul>
                            </div>
                            <div>
                              <div className="text-caption text-sitra-gray-500 mb-1">{t.keyMetric}</div>
                              <div className="text-sitra-gray-700">
                                {processInfo.diff.after.metric.name} ({processInfo.diff.after.metric.confidence})
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </details>
            )}

            {/* Question & Answer Form */}
            <div className="animate-slide-up stagger-1 opacity-0">
              <div className="sitra-card p-6">
                {/* Question */}
                <div className="mb-6 relative">
                  {isNavigating && (
                    <div className="absolute inset-0 bg-white/80 flex items-center justify-center rounded-input">
                      <svg
                        className="animate-spin h-5 w-5 text-sitra-gray-500"
                        viewBox="0 0 24 24"
                        fill="none"
                        aria-hidden="true"
                      >
                        <circle
                          className="opacity-25"
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                        />
                        <path
                          className="opacity-75"
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                        />
                      </svg>
                    </div>
                  )}
                  <p className="text-body text-sitra-gray-700 leading-relaxed">
                    {session.question}
                  </p>
                </div>

                {/* Answer Form */}
                <form onSubmit={handleSubmitAnswer}>
                  <div className="space-y-4">
                    <label htmlFor="answer" className="sr-only">
                      {t.writeInOwnWords}
                    </label>
                    <textarea
                      id="answer"
                      value={answer}
                      onChange={handleAnswerChange}
                      rows={6}
                      required
                      className="sitra-input resize-none"
                      placeholder={t.writeInOwnWords}
                      disabled={isSubmitting}
                    />

                    {error && (
                      <div
                        className="bg-sitra-blush border border-sitra-rose rounded-input px-4 py-3 text-sitra-gray-700 text-small"
                        role="alert"
                      >
                        {error}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={isSubmitting || !answer.trim()}
                      className="w-full sitra-btn-primary py-3"
                      aria-busy={isSubmitting}
                    >
                      {isSubmitting ? (
                        <span className="flex items-center justify-center gap-2">
                          <svg
                            className="animate-spin h-5 w-5"
                            viewBox="0 0 24 24"
                            fill="none"
                            aria-hidden="true"
                          >
                            <circle
                              className="opacity-25"
                              cx="12"
                              cy="12"
                              r="10"
                              stroke="currentColor"
                              strokeWidth="4"
                            />
                            <path
                              className="opacity-75"
                              fill="currentColor"
                              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                            />
                          </svg>
                          {t.loading}
                        </span>
                      ) : (
                        t.submit
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </div>

            {/* Current Slide Preview */}
            <div className="animate-fade-in stagger-2 opacity-0">
              <div className="bg-sitra-white border border-sitra-gray-200 rounded-card p-5">
                <h3 className="text-small font-medium text-sitra-gray-500 mb-3 uppercase tracking-wide">
                  {lang === 'fi' ? 'Nykyinen sisältö' : 'Nuvarande innehåll'}
                </h3>
                <div className="space-y-3 text-small">
                  <p className="text-sitra-gray-700">
                    <span className="font-medium text-sitra-gray-500">{t.core}:</span>{' '}
                    {session.current_slide.core}
                  </p>
                  <div>
                    <span className="font-medium text-sitra-gray-500">Bullets:</span>
                    <ul className="list-disc list-inside text-sitra-gray-700 mt-1 ml-1">
                      {session.current_slide.bullets.map((bullet, idx) => (
                        <li key={idx}>{bullet}</li>
                      ))}
                    </ul>
                  </div>
                  <p className="text-sitra-gray-700">
                    <span className="font-medium text-sitra-gray-500">{t.keyMetric}:</span>{' '}
                    {session.current_slide.metric.name} ({session.current_slide.metric.confidence})
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
};

export default SessionSparringClient;
