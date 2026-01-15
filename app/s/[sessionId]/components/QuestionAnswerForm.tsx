import { type FormEvent, type ChangeEvent, useRef, useEffect } from 'react';
import { UI_TEXTS } from '@/lib/constants';
import type { Language } from '../types';
import LoadingSpinner from './LoadingSpinner';

const MIN_CHARACTERS = 100;
const MAX_CHARACTERS = 500;

interface QuestionAnswerFormProps {
  question: string;
  answer: string;
  onAnswerChange: (e: ChangeEvent<HTMLTextAreaElement>) => void;
  onSubmit: (e: FormEvent<HTMLFormElement>) => void;
  isSubmitting: boolean;
  isNavigating: boolean;
  error: string | null;
  lang: Language;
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
}: QuestionAnswerFormProps) => {
  const t = UI_TEXTS[lang];
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  
  const characterCount = answer.length;
  const isTooShort = characterCount < MIN_CHARACTERS;
  const isTooLong = characterCount > MAX_CHARACTERS;
  const isValidLength = !isTooShort && !isTooLong;
  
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
            <textarea
              ref={textareaRef}
              id="answer"
              value={answer}
              onChange={onAnswerChange}
              rows={8}
              required
              minLength={MIN_CHARACTERS}
              maxLength={MAX_CHARACTERS}
              className="sitra-input resize-y min-h-[200px]"
              placeholder={t.writeInOwnWords}
              disabled={isSubmitting}
              aria-describedby="character-count"
            />
            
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
                <span className="text-sitra-rose">{t.tooLong}</span>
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
              disabled={isSubmitting || !answer.trim() || !isValidLength}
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
