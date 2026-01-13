'use client';

import {
  useState,
  useEffect,
  useCallback,
  type FormEvent,
  type ChangeEvent,
} from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { type Language, UI_TEXTS, SLIDE_TITLES_BY_LANGUAGE } from '@/lib/constants';
import type { Slide, ValidationResult, Deck } from '@/lib/schemas';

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
}

interface SessionSparringClientProps {
  sessionId: string;
  initialToken?: string;
  initialLang: Language;
}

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
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [lastStatus, setLastStatus] = useState<'revise' | 'advanced' | 'done' | null>(null);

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
      if (!token) return;
      if (!Number.isInteger(slideIndex) || slideIndex < 1 || slideIndex > 10) return;

      setIsLoading(true);
      setError(null);
      setLastStatus(null);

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
        setSession(data);
        setAnswer('');
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error');
      } finally {
        setIsLoading(false);
      }
    },
    [lang, sessionId, token]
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

  const handleCopyDeck = async () => {
    if (session?.deck) {
      await navigator.clipboard.writeText(JSON.stringify(session.deck, null, 2));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleStartNew = () => {
    router.push(`/?lang=${lang}`);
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

  // Done state
  if (session.phase === 'done') {
    return (
      <main className="min-h-screen bg-sitra-white">
        {/* Header */}
        <header className="py-6 px-6 border-b border-sitra-gray-200">
          <div className="max-w-4xl mx-auto">
            <Image
              src="/sitra-logo.svg"
              alt="Sitra"
              width={80}
              height={28}
              className="h-6 w-auto"
            />
          </div>
        </header>

        <div className="px-6 py-12">
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-10 animate-fade-in">
              <h1 className="text-h1 font-bold text-sitra-black mb-3">
                {t.deckComplete}
              </h1>
              <p className="text-body text-sitra-gray-500">
                {session.deck_preview.meta.one_liner}
              </p>
            </div>

            {/* Final deck JSON */}
            <div className="animate-slide-up stagger-1 opacity-0">
              <div className="sitra-card p-6">
                <div className="flex justify-between items-center mb-4">
                  <h2 className="text-h3 font-semibold text-sitra-gray-700">Deck JSON</h2>
                  <button
                    onClick={handleCopyDeck}
                    className="sitra-btn-secondary text-small py-2 px-4"
                    type="button"
                  >
                    {copied ? t.copied : t.copyDeck}
                  </button>
                </div>
                <pre className="bg-sitra-gray-50 rounded-input p-4 overflow-auto max-h-[60vh] text-small text-sitra-gray-600 font-mono">
                  {JSON.stringify(session.deck, null, 2)}
                </pre>
              </div>
            </div>

            {/* Start new button */}
            <div className="text-center mt-10 animate-fade-in stagger-2 opacity-0">
              <button
                onClick={handleStartNew}
                className="sitra-btn-primary"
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

  // Guided flow state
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
                          disabled={isSubmitting}
                          className={`w-full text-left flex items-center gap-3 px-3 py-2.5 rounded-button text-small transition-colors focus:outline-none focus:ring-2 focus:ring-sitra-black focus:ring-offset-2 focus:ring-offset-sitra-white ${
                            isCurrent
                              ? 'bg-sitra-black text-white'
                              : isCompleted
                              ? 'bg-sitra-sage text-sitra-gray-700 hover:bg-sitra-sage/80'
                              : 'text-sitra-gray-500 hover:bg-sitra-gray-50'
                          } ${isSubmitting ? 'opacity-60 cursor-not-allowed' : ''}`}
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

            {/* Question & Answer Form */}
            <div className="animate-slide-up stagger-1 opacity-0">
              <div className="sitra-card p-6">
                {/* Question */}
                <div className="mb-6">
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
                    <span className="font-medium text-sitra-gray-500">Core:</span>{' '}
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
                    <span className="font-medium text-sitra-gray-500">Metric:</span>{' '}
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
