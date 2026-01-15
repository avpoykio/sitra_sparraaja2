import Image from 'next/image';
import { UI_TEXTS } from '@/lib/constants';
import type { Deck, Language, SlideInputs } from '../types';
import DeckSlideshow from './DeckSlideshow';
import LeadCaptureForm from './LeadCaptureForm';
import LoadingSpinner from './LoadingSpinner';

interface DoneViewProps {
  deck: Deck;
  lang: Language;
  slideInputs?: SlideInputs;
  sessionId: string;
  token: string | null;
  showLeadForm: boolean;
  onLeadCaptureSuccess: () => void;
  onLeadCaptureCancel: () => void;
  onDownloadPdf: () => void;
  onStartNew: () => void;
  isDownloading: boolean;
  error: string | null;
}

const DoneView = ({
  deck,
  lang,
  slideInputs,
  sessionId,
  token,
  showLeadForm,
  onLeadCaptureSuccess,
  onLeadCaptureCancel,
  onDownloadPdf,
  onStartNew,
  isDownloading,
  error,
}: DoneViewProps) => {
  const t = UI_TEXTS[lang];

  return (
    <main className="min-h-screen bg-sitra-gray-50">
      {/* Lead Capture Modal */}
      {showLeadForm && token && (
        <LeadCaptureForm
          sessionId={sessionId}
          token={token}
          lang={lang}
          onSuccess={onLeadCaptureSuccess}
          onCancel={onLeadCaptureCancel}
        />
      )}

      {/* Header */}
      <header className="bg-sitra-white py-4 px-6 border-b border-sitra-gray-200">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <Image
            src="/sitra-logo.svg"
            alt="Sitra"
            width={80}
            height={28}
            className="h-6 w-auto"
          />
          <span className="sitra-badge sitra-badge-success">
            {t.deckComplete}
          </span>
        </div>
      </header>

      <div className="px-4 md:px-6 py-8 md:py-12">
        <div className="max-w-5xl mx-auto">
          {/* Title Section */}
          <div className="text-center mb-8 animate-fade-in">
            <h1 className="text-h1 md:text-display font-bold text-sitra-black mb-3">
              {deck.meta.title}
            </h1>
            <p className="text-body text-sitra-gray-500">
              {deck.meta.one_liner}
            </p>
          </div>

          {/* Slideshow */}
          <div className="animate-slide-up mb-8">
            <DeckSlideshow deck={deck} lang={lang} slideInputs={slideInputs} />
          </div>

          {/* Error Display */}
          {error && (
            <div
              className="bg-sitra-blush border border-sitra-rose rounded-input px-4 py-3 text-sitra-gray-700 text-small mb-6 max-w-md mx-auto"
              role="alert"
            >
              {error}
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mt-8 animate-fade-in">
            <button
              onClick={onDownloadPdf}
              disabled={isDownloading}
              className="sitra-btn-primary py-3 px-8 min-w-[200px]"
              type="button"
              aria-busy={isDownloading}
            >
              {isDownloading ? (
                <span className="flex items-center justify-center gap-2">
                  <LoadingSpinner />
                  {t.downloading}
                </span>
              ) : (
                <span className="flex items-center justify-center gap-2">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  {t.downloadPdf}
                </span>
              )}
            </button>

            <button
              onClick={onStartNew}
              className="sitra-btn-secondary py-3 px-8 min-w-[200px]"
              type="button"
            >
              {t.startNew}
            </button>
          </div>
        </div>
      </div>
    </main>
  );
};

export default DoneView;
