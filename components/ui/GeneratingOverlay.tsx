'use client';

import { useState, useEffect, useMemo } from 'react';
import { UI_TEXTS, SLIDE_TITLES_BY_LANGUAGE, type Language } from '@/lib/constants';

interface GeneratingOverlayProps {
  isVisible: boolean;
  lang: Language;
}

// Staggered text component - each character animates in with delay
const StaggeredText = ({ 
  text, 
  key: textKey 
}: { 
  text: string; 
  key: string;
}) => {
  const characters = useMemo(() => text.split(''), [text]);
  
  return (
    <span className="inline-block" key={textKey}>
      {characters.map((char, index) => (
        <span
          key={`${textKey}-${index}`}
          className="inline-block animate-char-in"
          style={{
            animationDelay: `${index * 30}ms`,
            animationFillMode: 'both',
          }}
        >
          {char === ' ' ? '\u00A0' : char}
        </span>
      ))}
    </span>
  );
};

const GeneratingOverlay = ({ isVisible, lang }: GeneratingOverlayProps) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isAnimating, setIsAnimating] = useState(true);
  
  const t = UI_TEXTS[lang];
  const slideTitles = SLIDE_TITLES_BY_LANGUAGE[lang];
  
  // Cycle through slide titles
  useEffect(() => {
    if (!isVisible) return;
    
    const interval = setInterval(() => {
      setIsAnimating(false);
      
      // Brief pause before showing next title
      setTimeout(() => {
        setCurrentIndex((prev) => (prev + 1) % slideTitles.length);
        setIsAnimating(true);
      }, 200);
    }, 2800);
    
    return () => clearInterval(interval);
  }, [isVisible, slideTitles.length]);
  
  // Reset index when overlay becomes visible
  useEffect(() => {
    if (isVisible) {
      setCurrentIndex(0);
      setIsAnimating(true);
    }
  }, [isVisible]);
  
  if (!isVisible) return null;
  
  const currentSlideTitle = slideTitles[currentIndex];
  
  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center"
      role="alert"
      aria-live="polite"
      aria-busy="true"
    >
      {/* Backdrop with subtle blur */}
      <div 
        className="absolute inset-0 bg-sitra-white/90 backdrop-blur-sm animate-fade-in"
        aria-hidden="true"
      />
      
      {/* Content - minimal, typography-focused */}
      <div className="relative z-10 flex flex-col items-center gap-8 p-8 max-w-lg text-center">
        {/* Prefix text - subtle gray */}
        <p className="text-small text-sitra-gray-400 font-medium tracking-wide uppercase">
          {t.generatingLoader.prefix}
        </p>
        
        {/* Rotating slide title with stagger animation */}
        <div className="min-h-[2rem] flex items-center justify-center">
          <h2 
            className={`text-h3 font-medium text-sitra-black tracking-tight transition-opacity duration-200 ${
              isAnimating ? 'opacity-100' : 'opacity-0'
            }`}
          >
            {isAnimating && (
              <StaggeredText 
                text={currentSlideTitle} 
                key={`slide-${currentIndex}`} 
              />
            )}
          </h2>
        </div>
        
        {/* Minimal progress line */}
        <div className="w-48 h-px bg-sitra-gray-200 relative overflow-hidden">
          <div 
            className="absolute inset-y-0 left-0 bg-sitra-black transition-all duration-500 ease-out"
            style={{ width: `${((currentIndex + 1) / slideTitles.length) * 100}%` }}
          />
        </div>
      </div>
    </div>
  );
};

export default GeneratingOverlay;
