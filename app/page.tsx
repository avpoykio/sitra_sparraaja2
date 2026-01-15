'use client';

import { useState, type FormEvent, type ChangeEvent } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { type Language, LANGUAGES, UI_TEXTS } from '@/lib/constants';
import ScrollMorphHero from '@/components/ui/scroll-morph-hero';
import GeneratingOverlay from '@/components/ui/GeneratingOverlay';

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
  const hero = t.landingHero;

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

  // --- Hero Content Components ---
  const AboveFoldContent = (
    <div className="max-w-md mx-auto space-y-6">
      <Image
        src="/sitra-logo.svg"
        alt="Sitra"
        width={120}
        height={42}
        className="mx-auto mb-4"
        priority
      />
      <h1 className="text-2xl md:text-4xl lg:text-5xl font-bold text-sitra-black leading-tight tracking-tight">
        {hero.headline}
      </h1>
      <p className="text-base md:text-lg text-sitra-gray-600 leading-relaxed">
        {hero.subhead}
      </p>
      {/* Animated Scroll Indicator */}
      <div className="flex flex-col items-center gap-2 mt-4">
        <motion.div
          className="w-6 h-10 rounded-full border-2 border-sitra-gray-400 flex justify-center pt-2"
          initial={{ opacity: 0.6 }}
          animate={{ opacity: [0.6, 1, 0.6] }}
          transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
        >
          <motion.div
            className="w-1.5 h-2.5 bg-sitra-gray-400 rounded-full"
            initial={{ y: 0, opacity: 1 }}
            animate={{ y: [0, 8, 0], opacity: [1, 0.3, 1] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
          />
        </motion.div>
        <motion.svg
          className="w-4 h-4 text-sitra-gray-400"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          initial={{ y: 0 }}
          animate={{ y: [0, 4, 0] }}
          transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
        </motion.svg>
      </div>
    </div>
  );

  const Stage1Content = (
    <div className="max-w-lg mx-auto space-y-3">
      <h2 className="text-xl md:text-2xl font-semibold text-sitra-gray-800">
        {hero.stage1.headline}
      </h2>
      <p className="text-sm md:text-base text-sitra-gray-600">
        {hero.stage1.copy}
      </p>
      <p className="text-xs font-medium text-sitra-gray-400 uppercase tracking-widest">
        {hero.stage1.micro}
      </p>
    </div>
  );

  const Stage2Content = (
    <div className="max-w-lg mx-auto space-y-3">
      <h2 className="text-xl md:text-2xl font-semibold text-sitra-gray-800">
        {hero.stage2.headline}
      </h2>
      <p className="text-sm md:text-base text-sitra-gray-600">
        {hero.stage2.copy}
      </p>
      <p className="text-xs font-medium text-sitra-gray-400 uppercase tracking-widest">
        {hero.stage2.micro}
      </p>
    </div>
  );

  const Stage3Content = (
    <div className="max-w-lg mx-auto space-y-3">
      <h2 className="text-xl md:text-2xl font-semibold text-sitra-gray-800">
        {hero.stage3.headline}
      </h2>
      <p className="text-sm md:text-base text-sitra-gray-600">
        {hero.stage3.copy}
      </p>
      <p className="text-xs font-medium text-sitra-gray-400 uppercase tracking-widest">
        {hero.stage3.micro}
      </p>
    </div>
  );

  const Stage4Content = (
    <div className="max-w-lg mx-auto space-y-4">
      <h2 className="text-2xl md:text-3xl font-semibold text-sitra-gray-900">
        {hero.stage4.headline}
      </h2>
      <p className="text-sm md:text-base text-sitra-gray-600">
        {hero.stage4.copy}
      </p>
    </div>
  );

  const Stage5Content = (
    <div className="max-w-xl mx-auto w-full px-4">
      <form
        onSubmit={handleSubmit}
        className="sitra-card p-6 md:p-8 space-y-5 bg-white/95 backdrop-blur-sm shadow-xl"
      >
        {/* Organisation Name */}
        <div className="space-y-2">
          <label
            htmlFor="heroOrganisationName"
            className="block text-small font-medium text-sitra-gray-600"
          >
            {t.organisationName}
          </label>
          <input
            id="heroOrganisationName"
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
            htmlFor="heroIdeaRaw"
            className="block text-small font-medium text-sitra-gray-600"
          >
            {t.ideaRaw}
          </label>
          <textarea
            id="heroIdeaRaw"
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
            htmlFor="heroOptionalContext"
            className="block text-small font-medium text-sitra-gray-600"
          >
            {t.optionalContext}
          </label>
          <textarea
            id="heroOptionalContext"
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
    </div>
  );

  return (
    <main className="min-h-screen bg-sitra-white">
      {/* Generating Overlay - shown during initial deck creation */}
      <GeneratingOverlay isVisible={isLoading} lang={lang} />

      {/* Language Selector - Fixed top right */}
      <div className="fixed top-4 right-4 z-50">
        <select
          value={lang}
          onChange={handleLangChange}
          className="bg-white/90 backdrop-blur border border-sitra-gray-200 rounded-button px-3 py-2 text-small text-sitra-gray-600 focus:border-sitra-black focus:outline-none transition-colors shadow-sm"
          aria-label="Select language"
        >
          {(Object.keys(LANGUAGES) as Language[]).map((l) => (
            <option key={l} value={l}>
              {LANGUAGES[l]}
            </option>
          ))}
        </select>
      </div>

      {/* Hero Section with Scroll Morph Animation */}
      <section className="h-screen w-full">
        <ScrollMorphHero
          aboveFoldContent={AboveFoldContent}
          stage1Content={Stage1Content}
          stage2Content={Stage2Content}
          stage3Content={Stage3Content}
          stage4Content={Stage4Content}
          stage5Content={Stage5Content}
        />
      </section>
    </main>
  );
};

export default HomePage;
