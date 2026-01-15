'use client';

import { useState, useCallback, type FormEvent, type ChangeEvent } from 'react';
import { useRouter } from 'next/navigation';
import { type Language } from '@/lib/constants';

export interface UseCreateSessionReturn {
  // State
  lang: Language;
  organisationName: string;
  ideaRaw: string;
  optionalContext: string;
  isLoading: boolean;
  error: string | null;

  // Handlers
  handleLangChange: (e: ChangeEvent<HTMLSelectElement>) => void;
  handleOrganisationChange: (e: ChangeEvent<HTMLInputElement>) => void;
  handleIdeaChange: (e: ChangeEvent<HTMLTextAreaElement>) => void;
  handleContextChange: (e: ChangeEvent<HTMLTextAreaElement>) => void;
  handleSubmit: (e: FormEvent<HTMLFormElement>) => Promise<void>;

  // Setters (for controlled language selector outside the form)
  setLang: (lang: Language) => void;
}

export const useCreateSession = (
  initialLang: Language = 'fi'
): UseCreateSessionReturn => {
  const router = useRouter();
  const [lang, setLang] = useState<Language>(initialLang);
  const [organisationName, setOrganisationName] = useState('');
  const [ideaRaw, setIdeaRaw] = useState('');
  const [optionalContext, setOptionalContext] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLangChange = useCallback((e: ChangeEvent<HTMLSelectElement>) => {
    setLang(e.target.value as Language);
  }, []);

  const handleOrganisationChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      setOrganisationName(e.target.value);
    },
    []
  );

  const handleIdeaChange = useCallback((e: ChangeEvent<HTMLTextAreaElement>) => {
    setIdeaRaw(e.target.value);
  }, []);

  const handleContextChange = useCallback(
    (e: ChangeEvent<HTMLTextAreaElement>) => {
      setOptionalContext(e.target.value);
    },
    []
  );

  const handleSubmit = useCallback(
    async (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      setError(null);
      setIsLoading(true);

      try {
        const response = await fetch(`/api/sessions?lang=${lang}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-lang': lang,
          },
          body: JSON.stringify({
            organisation_name: organisationName,
            idea_raw: ideaRaw,
            optional_context: optionalContext || undefined,
          }),
        });

        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.error || 'Failed to create session');
        }

        const data = await response.json();

        localStorage.setItem(`session_token_${data.session_id}`, data.token);
        router.push(`/s/${data.session_id}?t=${data.token}&lang=${lang}`);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error');
      } finally {
        setIsLoading(false);
      }
    },
    [lang, organisationName, ideaRaw, optionalContext, router]
  );

  return {
    lang,
    organisationName,
    ideaRaw,
    optionalContext,
    isLoading,
    error,
    handleLangChange,
    handleOrganisationChange,
    handleIdeaChange,
    handleContextChange,
    handleSubmit,
    setLang,
  };
};
