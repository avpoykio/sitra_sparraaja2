import { UI_TEXTS } from '@/lib/constants';
import type { Slide, Language } from '../types';

interface CurrentSlidePreviewProps {
  slide: Slide;
  lang: Language;
}

const CurrentSlidePreview = ({ slide, lang }: CurrentSlidePreviewProps) => {
  const t = UI_TEXTS[lang];

  return (
    <div className="animate-fade-in stagger-2 opacity-0">
      <div className="bg-sitra-white border border-sitra-gray-200 rounded-card p-5">
        <h3 className="text-small font-medium text-sitra-gray-500 mb-3 uppercase tracking-wide">
          {lang === 'fi' ? 'Nykyinen sisältö' : 'Nuvarande innehåll'}
        </h3>
        <div className="space-y-3 text-small">
          <p className="text-sitra-gray-700">
            <span className="font-medium text-sitra-gray-500">{t.core}:</span>{' '}
            {slide.core}
          </p>
          <div>
            <span className="font-medium text-sitra-gray-500">Bullets:</span>
            <ul className="list-disc list-inside text-sitra-gray-700 mt-1 ml-1">
              {slide.bullets.map((bullet, idx) => (
                <li key={idx}>{bullet}</li>
              ))}
            </ul>
          </div>
          <p className="text-sitra-gray-700">
            <span className="font-medium text-sitra-gray-500">{t.keyMetric}:</span>{' '}
            {slide.metric.name} ({slide.metric.confidence})
          </p>
        </div>
      </div>
    </div>
  );
};

export default CurrentSlidePreview;
