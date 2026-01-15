import { type FormEvent, type ChangeEvent, useRef, useEffect } from 'react';
import { UI_TEXTS } from '@/lib/constants';
import type { Language } from '../types';
import LoadingSpinner from './LoadingSpinner';

const MIN_CHARACTERS = 100;
const MAX_CHARACTERS = 500;

// Sparkle icon SVG component
const SparkleIcon = ({ className }: { className?: string }) => (
  <svg
    className={className}
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707" />
    <path d="M12 8l1.5 3.5L17 13l-3.5 1.5L12 18l-1.5-3.5L7 13l3.5-1.5L12 8z" />
  </svg>
);

interface QuestionAnswerFormProps {
  question: string;
  answer: string;
  onAnswerChange: (e: ChangeEvent<HTMLTextAreaElement>) => void;
  onSubmit: (e: FormEvent<HTMLFormElement>) => void;
  isSubmitting: boolean;
  isNavigating: boolean;
  error: string | null;
  lang: Language;
  onFillWithAI?: () => void;
  isFillingWithAI?: boolean;
}

const QuestionAnswerForm = ({
  question,
  answer,
  onAnswerChange,
  onSubmit,
  isSubmitting,
  isNavigating,
  error,
  lang,
  onFillWithAI,
  isFillingWithAI = false,
}: QuestionAnswerFormProps) => {
  const t = UI_TEXTS[lang];
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  
  const isDisabled = isSubmitting || isNavigating || isFillingWithAI;
  
  const characterCount = answer.length;
  const isTooShort = characterCount < MIN_CHARACTERS;
  const isTooLong = characterCount > MAX_CHARACTERS;
  const isValidLength = !isTooShort;
  
  // Auto-expand textarea as content grows
  useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = 'auto';
      textarea.style.height = `${textarea.scrollHeight}px`;
    }
  }, [answer]);

  return (
    <div className="animate-slide-up stagger-1 opacity-0">
      <div className="sitra-card p-6">
        {/* Question */}
        <div className="mb-6 relative">
          {isNavigating && (
            <div className="absolute inset-0 bg-white/80 flex items-center justify-center rounded-input">
              <LoadingSpinner className="text-sitra-gray-500" />
            </div>
          )}
          <p className="text-body text-sitra-gray-700 leading-relaxed">
            {question}
          </p>
        </div>

        {/* Answer Form */}
        <form onSubmit={onSubmit}>
          <div className="space-y-4">
            <label htmlFor="answer" className="sr-only">
              {t.writeInOwnWords}
            </label>
            <div className="relative">
              <textarea
                ref={textareaRef}
                id="answer"
                value={answer}
                onChange={onAnswerChange}
                rows={8}
                required
                minLength={MIN_CHARACTERS}
                className="sitra-input resize-y min-h-[200px]"
                placeholder={t.writeInOwnWords}
                disabled={isDisabled}
                aria-describedby="character-count"
              />
              
              {/* Fill with AI floating button */}
              {onFillWithAI && (
                <button
                  type="button"
                  onClick={onFillWithAI}
                  disabled={isDisabled}
                  className="absolute bottom-3 right-3 flex items-center gap-2 px-3 py-2 bg-gradient-to-r from-purple-500 to-indigo-500 text-white text-sm font-medium rounded-lg shadow-lg hover:from-purple-600 hover:to-indigo-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 hover:shadow-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2"
                  aria-label={lang === 'fi' ? 'Täytä tekoälyllä' : 'Fyll med AI'}
                  tabIndex={0}
                >
                  {isFillingWithAI ? (
                    <LoadingSpinner className="w-4 h-4" />
                  ) : (
                    <SparkleIcon className="w-4 h-4" />
                  )}
                  <span className="hidden sm:inline">
                    {lang === 'fi' ? 'Täytä AI:lla' : 'Fyll med AI'}
                  </span>
                </button>
              )}
            </div>
            
            {/* Character counter */}
            <div 
              id="character-count"
              className={`text-small flex items-center justify-between ${
                isTooShort 
                  ? 'text-sitra-rose' 
                  : isTooLong 
                    ? 'text-sitra-rose' 
                    : 'text-sitra-gray-500'
              }`}
              aria-live="polite"
            >
              <span>
                {characterCount} / {MAX_CHARACTERS} {t.characterCount}
              </span>
              {isTooShort && (
                <span className="text-sitra-rose">{t.tooShort}</span>
              )}
              {isTooLong && (
                <span className="text-sitra-rose">{t.pleaseCondenseAnswer}</span>
              )}
            </div>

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
              disabled={isDisabled || !answer.trim() || !isValidLength}
              className="w-full sitra-btn-primary py-3"
              aria-busy={isSubmitting}
            >
              {isSubmitting ? (
                <span className="flex items-center justify-center gap-2">
                  <LoadingSpinner />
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
  );
};

export default QuestionAnswerForm;
