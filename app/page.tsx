'use client';

import { useState, type FormEvent, type ChangeEvent } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { type Language, LANGUAGES, UI_TEXTS } from '@/lib/constants';

export const dynamic = 'force-static';

const HomePage = () => {
  const router = useRouter();
  const [lang, setLang] = useState<Language>('fi');
  const [organisationName, setOrganisationName] = useState('');
  const [ideaRaw, setIdeaRaw] = useState('');
  const [optionalContext, setOptionalContext] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const t = UI_TEXTS[lang];

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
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
  };

  const handleLangChange = (e: ChangeEvent<HTMLSelectElement>) => {
    setLang(e.target.value as Language);
  };

  const handleOrganisationChange = (e: ChangeEvent<HTMLInputElement>) => {
    setOrganisationName(e.target.value);
  };

  const handleIdeaChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
    setIdeaRaw(e.target.value);
  };

  const handleContextChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
    setOptionalContext(e.target.value);
  };

  return (
    <main className="min-h-screen bg-sitra-white">
      {/* Header with logo */}
      <header className="py-8 px-6">
        <div className="max-w-2xl mx-auto">
          <Image
            src="/sitra-logo.svg"
            alt="Sitra"
            width={100}
            height={35}
            className="h-8 w-auto"
            priority
          />
        </div>
      </header>

      {/* Main content */}
      <div className="px-6 pb-16">
        <div className="max-w-2xl mx-auto">
          {/* Title section */}
          <div className="mb-12 animate-fade-in">
            <h1 className="text-display font-bold text-sitra-black mb-4">
              IdeaSparraaja
            </h1>
            <p className="text-body text-sitra-gray-500">
              {lang === 'fi' 
                ? 'Kehitä ideaasi askel askeleelta sparraavan tekoälyn avulla'
                : 'Utveckla din idé steg för steg med AI-sparring'}
            </p>
          </div>

          {/* Form Card */}
          <div className="animate-slide-up stagger-1 opacity-0">
            <form
              onSubmit={handleSubmit}
              className="sitra-card p-8 space-y-6"
            >
              {/* Language Selector */}
              <div className="flex justify-end">
                <select
                  value={lang}
                  onChange={handleLangChange}
                  className="bg-sitra-gray-50 border border-sitra-gray-200 rounded-button px-3 py-2 text-small text-sitra-gray-600 focus:border-sitra-black focus:outline-none transition-colors"
                  aria-label="Select language"
                >
                  {(Object.keys(LANGUAGES) as Language[]).map((l) => (
                    <option key={l} value={l}>
                      {LANGUAGES[l]}
                    </option>
                  ))}
                </select>
              </div>

              {/* Organisation Name */}
              <div className="space-y-2">
                <label
                  htmlFor="organisationName"
                  className="block text-small font-medium text-sitra-gray-600"
                >
                  {t.organisationName}
                </label>
                <input
                  id="organisationName"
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
                  htmlFor="ideaRaw"
                  className="block text-small font-medium text-sitra-gray-600"
                >
                  {t.ideaRaw}
                </label>
                <textarea
                  id="ideaRaw"
                  value={ideaRaw}
                  onChange={handleIdeaChange}
                  required
                  rows={6}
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
                  htmlFor="optionalContext"
                  className="block text-small font-medium text-sitra-gray-600"
                >
                  {t.optionalContext}
                </label>
                <textarea
                  id="optionalContext"
                  value={optionalContext}
                  onChange={handleContextChange}
                  rows={3}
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
          </div>

          {/* Footer */}
          <footer className="text-center mt-12 animate-fade-in stagger-2 opacity-0">
            <p className="text-small text-sitra-gray-400">
              {lang === 'fi'
                ? '10 slidea. Yksi kerrallaan. Sparraten paremmaksi.'
                : '10 slides. En i taget. Sparring till bättre.'}
            </p>
          </footer>
        </div>
      </div>
    </main>
  );
};

export default HomePage;
