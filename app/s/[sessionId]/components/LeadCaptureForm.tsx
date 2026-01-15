'use client';

import { useState, type FormEvent } from 'react';
import { UI_TEXTS } from '@/lib/constants';
import type { Language } from '../types';
import LoadingSpinner from './LoadingSpinner';

interface LeadCaptureFormProps {
  sessionId: string;
  token: string;
  lang: Language;
  onSuccess: () => void;
  onCancel: () => void;
}

const LeadCaptureForm = ({
  sessionId,
  token,
  lang,
  onSuccess,
  onCancel,
}: LeadCaptureFormProps) => {
  const t = UI_TEXTS[lang];
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [organisation, setOrganisation] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const response = await fetch(`/api/sessions/${sessionId}/lead`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-session-token': token,
        },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          organisation: organisation.trim(),
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to submit details');
      }

      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 animate-fade-in">
      <div 
        className="bg-white rounded-card p-8 max-w-md w-full shadow-2xl animate-slide-up"
        role="dialog"
        aria-modal="true"
        aria-labelledby="lead-form-title"
      >
        <h2 id="lead-form-title" className="text-h2 font-bold text-sitra-black mb-2">
          {t.downloadPdf}
        </h2>
        <p className="text-body text-sitra-gray-500 mb-6">
          {t.enterDetailsToDownload}
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Name */}
          <div>
            <label
              htmlFor="contact-name"
              className="block text-small font-medium text-sitra-gray-600 mb-1"
            >
              {t.contactName} *
            </label>
            <input
              id="contact-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              minLength={2}
              className="sitra-input"
              placeholder={t.namePlaceholder}
              disabled={isSubmitting}
              autoFocus
            />
          </div>

          {/* Email */}
          <div>
            <label
              htmlFor="contact-email"
              className="block text-small font-medium text-sitra-gray-600 mb-1"
            >
              {t.contactEmail} *
            </label>
            <input
              id="contact-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="sitra-input"
              placeholder={t.emailPlaceholder}
              disabled={isSubmitting}
            />
          </div>

          {/* Phone */}
          <div>
            <label
              htmlFor="contact-phone"
              className="block text-small font-medium text-sitra-gray-600 mb-1"
            >
              {t.contactPhone} *
            </label>
            <input
              id="contact-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
              className="sitra-input"
              placeholder={t.phonePlaceholder}
              disabled={isSubmitting}
            />
          </div>

          {/* Organisation */}
          <div>
            <label
              htmlFor="contact-organisation"
              className="block text-small font-medium text-sitra-gray-600 mb-1"
            >
              {t.contactOrganisation} *
            </label>
            <input
              id="contact-organisation"
              type="text"
              value={organisation}
              onChange={(e) => setOrganisation(e.target.value)}
              required
              minLength={2}
              className="sitra-input"
              placeholder={t.organisationPlaceholder}
              disabled={isSubmitting}
            />
          </div>

          {error && (
            <div
              className="bg-sitra-blush border border-sitra-rose rounded-input px-4 py-3 text-sitra-gray-700 text-small"
              role="alert"
            >
              {error}
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onCancel}
              className="flex-1 sitra-btn-secondary py-3"
              disabled={isSubmitting}
            >
              {lang === 'fi' ? 'Peruuta' : 'Avbryt'}
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !name.trim() || !email.trim() || !phone.trim() || !organisation.trim()}
              className="flex-1 sitra-btn-primary py-3"
              aria-busy={isSubmitting}
            >
              {isSubmitting ? (
                <span className="flex items-center justify-center gap-2">
                  <LoadingSpinner />
                  {t.submittingDetails}
                </span>
              ) : (
                t.submitDetails
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default LeadCaptureForm;
