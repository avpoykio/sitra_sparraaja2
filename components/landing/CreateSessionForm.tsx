'use client';

import { type FormEvent, type ChangeEvent } from 'react';
import { type Language } from '@/lib/constants';

export interface CreateSessionFormProps {
  // Values
  lang: Language;
  organisationName: string;
  ideaRaw: string;
  optionalContext: string;
  isLoading: boolean;
  error: string | null;

  // Handlers
  handleOrganisationChange: (e: ChangeEvent<HTMLInputElement>) => void;
  handleIdeaChange: (e: ChangeEvent<HTMLTextAreaElement>) => void;
  handleContextChange: (e: ChangeEvent<HTMLTextAreaElement>) => void;
  handleSubmit: (e: FormEvent<HTMLFormElement>) => void;

  // Translations
  t: {
    organisationName: string;
    ideaRaw: string;
    optionalContext: string;
    loading: string;
    createSession: string;
  };

  // Optional: custom ID prefix for form fields (for accessibility when form appears multiple times)
  idPrefix?: string;

  // Optional: additional class for the form wrapper
  className?: string;
}

export const CreateSessionForm = ({
  lang,
  organisationName,
  ideaRaw,
  optionalContext,
  isLoading,
  error,
  handleOrganisationChange,
  handleIdeaChange,
  handleContextChange,
  handleSubmit,
  t,
  idPrefix = 'session',
  className = '',
}: CreateSessionFormProps) => {
  const orgId = `${idPrefix}OrganisationName`;
  const ideaId = `${idPrefix}IdeaRaw`;
  const contextId = `${idPrefix}OptionalContext`;

  return (
    <form
      onSubmit={handleSubmit}
      className={`sitra-card p-6 md:p-8 space-y-5 bg-white/95 backdrop-blur-sm shadow-xl ${className}`}
    >
      {/* Organisation Name */}
      <div className="space-y-2">
        <label
          htmlFor={orgId}
          className="block text-small font-medium text-sitra-gray-600"
        >
          {t.organisationName}
        </label>
        <input
          id={orgId}
          type="text"
          value={organisationName}
          onChange={handleOrganisationChange}
          required
          className="sitra-input"
          placeholder={lang === 'fi' ? 'Esim. Sitra' : 'T.ex. Sitra'}
        />
      </div>

      {/* Idea Raw */}
      <div className="space-y-2">
        <label
          htmlFor={ideaId}
          className="block text-small font-medium text-sitra-gray-600"
        >
          {t.ideaRaw}
        </label>
        <textarea
          id={ideaId}
          value={ideaRaw}
          onChange={handleIdeaChange}
          required
          rows={4}
          className="sitra-input resize-none"
          placeholder={
            lang === 'fi'
              ? 'Kuvaile ideasi omin sanoin. Mikä ongelma ratkeaa? Kenelle? Miten?'
              : 'Beskriv din idé med egna ord. Vilket problem löses? För vem? Hur?'
          }
        />
      </div>

      {/* Optional Context */}
      <div className="space-y-2">
        <label
          htmlFor={contextId}
          className="block text-small font-medium text-sitra-gray-600"
        >
          {t.optionalContext}
        </label>
        <textarea
          id={contextId}
          value={optionalContext}
          onChange={handleContextChange}
          rows={2}
          className="sitra-input resize-none"
          placeholder={
            lang === 'fi'
              ? 'Lisätietoja, taustaa, rajoitteita... (valinnainen)'
              : 'Ytterligare information, bakgrund, begränsningar... (valfritt)'
          }
        />
      </div>

      {/* Error Display */}
      {error && (
        <div
          className="bg-sitra-blush border border-sitra-rose rounded-input px-4 py-3 text-sitra-gray-700 text-small"
          role="alert"
        >
          {error}
        </div>
      )}

      {/* Submit Button */}
      <button
        type="submit"
        disabled={isLoading || !organisationName || !ideaRaw}
        className="w-full sitra-btn-primary py-4"
        aria-busy={isLoading}
      >
        {isLoading ? (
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
          t.createSession
        )}
      </button>
    </form>
  );
};

export default CreateSessionForm;
