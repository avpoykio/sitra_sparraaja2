'use client';

import { useState, useCallback, type KeyboardEvent } from 'react';
import { UI_TEXTS, KEY_SLIDES_FOR_NARRATIVE } from '@/lib/constants';
import type { Deck, Language, SlideInputs } from '../types';

interface DeckSlideshowProps {
  deck: Deck;
  lang: Language;
  slideInputs?: SlideInputs;
}

// Format user text into paragraphs
const formatNarrativeText = (text: string): string[] => {
  // Trim and normalize whitespace
  const trimmed = text.trim();
  if (!trimmed) return [];

  // Split by double newlines (user's intended paragraphs)
  const paragraphs = trimmed
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s+/g, ' ').trim())
    .filter((p) => p.length > 0);

  // If only one paragraph and it's very long (>500 chars), try to split at sentence boundaries
  if (paragraphs.length === 1 && paragraphs[0].length > 500) {
    // Avoid regex lookbehind for broad browser compatibility
    const sentences =
      paragraphs[0].match(/[^.!?]+[.!?]+|[^.!?]+$/g)?.map((s) => s.trim()).filter(Boolean) ?? [];
    const result: string[] = [];
    let current = '';
    for (const sentence of sentences) {
      if (current.length + sentence.length > 300 && current.length > 0) {
        result.push(current.trim());
        current = sentence;
      } else {
        current += (current ? ' ' : '') + sentence;
      }
    }
    if (current.trim()) {
      result.push(current.trim());
    }
    return result.length > 0 ? result : paragraphs;
  }

  return paragraphs;
};

const DeckSlideshow = ({ deck, lang, slideInputs }: DeckSlideshowProps) => {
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
              </div>
            </div>
          )}

          {/* Content Slides */}
          {currentSlide && (() => {
            // Check if this slide should show narrative (key slides only)
            const isKeySlide = KEY_SLIDES_FOR_NARRATIVE.includes(currentSlide.index as typeof KEY_SLIDES_FOR_NARRATIVE[number]);
            const narrativeEntry = slideInputs?.[String(currentSlide.index)];
            const narrativeParagraphs = isKeySlide && narrativeEntry?.text
              ? formatNarrativeText(narrativeEntry.text)
              : [];

            return (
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
                {/* Narrative Paragraphs (key slides only, from user input) */}
                {narrativeParagraphs.length > 0 && (
                  <div className="mb-4 md:mb-6 bg-sitra-sage/30 rounded-input p-4 border-l-4 border-sitra-mint">
                    <span className="text-caption font-semibold text-sitra-gray-500 uppercase tracking-wider block mb-2">
                      {t.narrativeLabel}
                    </span>
                    <div className="space-y-2">
                      {narrativeParagraphs.map((para, idx) => (
                        <p key={idx} className="text-small text-sitra-gray-700 leading-relaxed">
                          {para}
                        </p>
                      ))}
                    </div>
                  </div>
                )}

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
              </div>
            </div>
            );
          })()}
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

export default DeckSlideshow;
