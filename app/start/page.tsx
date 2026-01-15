'use client';

import Image from 'next/image';
import { type Language, LANGUAGES, UI_TEXTS } from '@/lib/constants';
import { useCreateSession } from '@/lib/hooks/useCreateSession';
import GeneratingOverlay from '@/components/ui/GeneratingOverlay';
import CreateSessionForm from '@/components/landing/CreateSessionForm';

export const dynamic = 'force-static';

const StartPage = () => {
  const {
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
  } = useCreateSession('fi');

  const t = UI_TEXTS[lang];
  const hero = t.landingHero;

  return (
    <main className="min-h-screen bg-sitra-white flex flex-col items-center justify-center px-4 py-12">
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

      {/* Centered Content */}
      <div className="w-full max-w-xl space-y-8">
        {/* Sitra Branding */}
        <div className="text-center space-y-4">
          <Image
            src="/sitra-logo.svg"
            alt="Sitra"
            width={120}
            height={42}
            className="mx-auto"
            priority
          />
          <h1 className="text-2xl md:text-3xl font-bold text-sitra-black leading-tight tracking-tight">
            {hero.headline}
          </h1>
          <p className="text-base md:text-lg text-sitra-gray-600 leading-relaxed max-w-md mx-auto">
            {hero.subhead}
          </p>
        </div>

        {/* Session Creation Form */}
        <CreateSessionForm
          lang={lang}
          organisationName={organisationName}
          ideaRaw={ideaRaw}
          optionalContext={optionalContext}
          isLoading={isLoading}
          error={error}
          handleOrganisationChange={handleOrganisationChange}
          handleIdeaChange={handleIdeaChange}
          handleContextChange={handleContextChange}
          handleSubmit={handleSubmit}
          t={t}
          idPrefix="start"
        />
      </div>
    </main>
  );
};

export default StartPage;
