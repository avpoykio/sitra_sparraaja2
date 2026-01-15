'use client';

import Image from 'next/image';
import { motion } from 'framer-motion';
import { type Language, LANGUAGES, UI_TEXTS } from '@/lib/constants';
import { useCreateSession } from '@/lib/hooks/useCreateSession';
import ScrollMorphHero from '@/components/ui/scroll-morph-hero';
import GeneratingOverlay from '@/components/ui/GeneratingOverlay';
import CreateSessionForm from '@/components/landing/CreateSessionForm';

export const dynamic = 'force-static';

const HomePage = () => {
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
        idPrefix="hero"
      />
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
