import type { SlideTitle } from '../types';

interface SlideNavigationProps {
  slides: SlideTitle[];
  currentSlideIndex: number;
  onNavigate: (slideIndex: number) => void;
  disabled?: boolean;
}

const SlideNavigation = ({
  slides,
  currentSlideIndex,
  onNavigate,
  disabled = false,
}: SlideNavigationProps) => {
  return (
    <div className="bg-sitra-white border-b border-sitra-gray-200 py-4 px-4 md:px-6 overflow-x-auto">
      <div className="max-w-6xl mx-auto">
        <nav aria-label="Slides" className="flex gap-3 min-w-max">
          {slides.map((slide) => {
            const slideNum = slide.index;
            const isCompleted = Boolean(slide.completed);
            const isCurrent = Boolean(slide.current) || slideNum === currentSlideIndex;

            return (
              <button
                key={slideNum}
                type="button"
                onClick={() => onNavigate(slideNum)}
                disabled={disabled}
                className={`group relative flex-shrink-0 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-sitra-black focus:ring-offset-2 ${
                  disabled ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'
                }`}
                aria-label={`Go to slide ${slideNum}: ${slide.title}`}
                aria-current={isCurrent ? 'page' : undefined}
              >
                {/* Slide thumbnail (16:9 aspect ratio) */}
                <div
                  className={`relative w-24 sm:w-28 md:w-32 rounded-md overflow-hidden shadow-sm transition-all duration-200 ${
                    isCurrent
                      ? 'ring-2 ring-sitra-black ring-offset-2 scale-105'
                      : 'hover:scale-105 hover:shadow-md'
                  }`}
                  style={{ aspectRatio: '16/9' }}
                >
                  {/* Slide background */}
                  <div
                    className={`absolute inset-0 ${
                      isCurrent
                        ? 'bg-sitra-black'
                        : isCompleted
                        ? 'bg-gradient-to-br from-sitra-sage to-sitra-mint'
                        : 'bg-sitra-gray-100'
                    }`}
                  />
                  
                  {/* Slide content preview */}
                  <div className="absolute inset-0 flex flex-col p-1.5 sm:p-2">
                    {/* Slide number badge */}
                    <div
                      className={`self-end w-4 h-4 sm:w-5 sm:h-5 rounded-full flex items-center justify-center text-[8px] sm:text-[10px] font-bold ${
                        isCurrent
                          ? 'bg-white text-sitra-black'
                          : isCompleted
                          ? 'bg-sitra-gray-700 text-white'
                          : 'bg-sitra-gray-300 text-sitra-gray-700'
                      }`}
                    >
                      {isCompleted ? '✓' : slideNum}
                    </div>
                    
                    {/* Slide title preview */}
                    <div className="flex-1 flex items-end">
                      <div
                        className={`text-[7px] sm:text-[8px] md:text-[9px] font-medium leading-tight line-clamp-2 ${
                          isCurrent
                            ? 'text-white'
                            : isCompleted
                            ? 'text-sitra-gray-700'
                            : 'text-sitra-gray-500'
                        }`}
                      >
                        {slide.title}
                      </div>
                    </div>
                  </div>
                  
                  {/* Hover overlay for non-current slides */}
                  {!isCurrent && (
                    <div className="absolute inset-0 bg-sitra-black/0 group-hover:bg-sitra-black/10 transition-colors" />
                  )}
                </div>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
};

export default SlideNavigation;
