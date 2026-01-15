import { UI_TEXTS, type Language } from '@/lib/constants';

interface SectionNavigationProps {
  currentSlideIndex: number;
  totalSlides: number;
  onNavigate: (slideIndex: number) => void;
  disabled?: boolean;
  lang: Language;
}

const SectionNavigation = ({
  currentSlideIndex,
  totalSlides,
  onNavigate,
  disabled = false,
  lang,
}: SectionNavigationProps) => {
  const t = UI_TEXTS[lang];

  const isFirstSlide = currentSlideIndex === 1;
  const isLastSlide = currentSlideIndex === totalSlides;

  const handlePrevious = () => {
    if (!isFirstSlide && !disabled) {
      onNavigate(currentSlideIndex - 1);
    }
  };

  const handleNext = () => {
    if (!isLastSlide && !disabled) {
      onNavigate(currentSlideIndex + 1);
    }
  };

  const handleKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    action: 'previous' | 'next'
  ) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (action === 'previous') {
        handlePrevious();
      } else {
        handleNext();
      }
    }
  };

  return (
    <nav
      className="flex items-center justify-between pt-6 mt-6 border-t border-sitra-gray-200"
      aria-label="Section navigation"
    >
      {/* Previous button - always rendered for layout, hidden visually on first slide */}
      <div className={isFirstSlide ? 'invisible' : ''}>
        <button
          type="button"
          onClick={handlePrevious}
          onKeyDown={(e) => handleKeyDown(e, 'previous')}
          disabled={disabled || isFirstSlide}
          className={`group inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-small font-medium transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-sitra-black focus:ring-offset-2 ${
            disabled
              ? 'bg-sitra-gray-100 text-sitra-gray-400 cursor-not-allowed'
              : 'bg-sitra-gray-100 text-sitra-gray-700 hover:bg-sitra-gray-200 hover:text-sitra-black'
          }`}
          aria-label={`${t.previousSlide}: ${lang === 'fi' ? 'Siirry edelliseen osioon' : 'Gå till föregående sektion'}`}
          tabIndex={isFirstSlide ? -1 : 0}
        >
          {/* Left arrow icon */}
          <svg
            className={`w-4 h-4 transition-transform duration-200 ${
              disabled ? '' : 'group-hover:-translate-x-0.5'
            }`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M15 19l-7-7 7-7"
            />
          </svg>
          <span>{t.previousSlide}</span>
        </button>
      </div>

      {/* Slide indicator */}
      <span className="text-small text-sitra-gray-500 font-medium" aria-live="polite">
        {currentSlideIndex} {t.slideOf} {totalSlides}
      </span>

      {/* Next button - always rendered for layout, hidden visually on last slide */}
      <div className={isLastSlide ? 'invisible' : ''}>
        <button
          type="button"
          onClick={handleNext}
          onKeyDown={(e) => handleKeyDown(e, 'next')}
          disabled={disabled || isLastSlide}
          className={`group inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-small font-medium transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-sitra-black focus:ring-offset-2 ${
            disabled
              ? 'bg-sitra-gray-200 text-sitra-gray-400 cursor-not-allowed'
              : 'bg-sitra-black text-white hover:bg-sitra-gray-800'
          }`}
          aria-label={`${t.nextSlide}: ${lang === 'fi' ? 'Siirry seuraavaan osioon' : 'Gå till nästa sektion'}`}
          tabIndex={isLastSlide ? -1 : 0}
        >
          <span>{t.nextSlide}</span>
          {/* Right arrow icon */}
          <svg
            className={`w-4 h-4 transition-transform duration-200 ${
              disabled ? '' : 'group-hover:translate-x-0.5'
            }`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M9 5l7 7-7 7"
            />
          </svg>
        </button>
      </div>
    </nav>
  );
};

export default SectionNavigation;
