'use client';

import { useState } from 'react';
import { UI_TEXTS, MISSING_CODE_LABELS } from '@/lib/constants';
import type {
  Slide,
  ValidationResult,
  ProcessInfo,
  ChecklistItem,
  MissingCode,
  Language,
} from '../types';

interface AISidebarPanelProps {
  validation: ValidationResult | null;
  processInfo: ProcessInfo | null;
  currentChecklist: ChecklistItem[];
  missingCodes: MissingCode[];
  currentSlide: Slide;
  lang: Language;
  showSlideComplete?: boolean;
}

const AISidebarPanel = ({
  validation,
  processInfo,
  currentChecklist,
  missingCodes,
  currentSlide,
  lang,
  showSlideComplete = false,
}: AISidebarPanelProps) => {
  const t = UI_TEXTS[lang];
  const missingLabels = MISSING_CODE_LABELS[lang];
  const [isProcessExpanded, setIsProcessExpanded] = useState(false);
  const [isCurrentContentExpanded, setIsCurrentContentExpanded] = useState(false);

  // If absolutely no data to show, don't render
  if (!validation && !processInfo && !currentSlide) {
    return null;
  }

  type AISidebarGrade = ValidationResult['grade'] | 'Poor';

  const effectiveGrade: AISidebarGrade =
    validation && !validation.passes_minimum ? 'Poor' : validation?.grade ?? 'Satisfactory';

  const getGradeLabel = (grade: AISidebarGrade): string => {
    switch (grade) {
      case 'Poor':
        return t.gradePoor;
      case 'Excellent':
        return t.gradeExcellent;
      case 'Good':
        return t.gradeGood;
      case 'Satisfactory':
        return t.gradeSatisfactory;
      default:
        return grade;
    }
  };

  const getGradeColor = (grade: AISidebarGrade): string => {
    switch (grade) {
      case 'Poor':
        return 'bg-red-100 text-red-900';
      case 'Excellent':
        return 'bg-sitra-sage text-sitra-gray-800';
      case 'Good':
        return 'bg-sitra-mint text-sitra-gray-800';
      case 'Satisfactory':
        return 'bg-sitra-sun text-sitra-gray-800';
      default:
        return 'bg-sitra-gray-200 text-sitra-gray-600';
    }
  };

  const getStatusDotColor = (grade: AISidebarGrade): string => {
    switch (grade) {
      case 'Poor':
        return 'bg-red-500';
      case 'Excellent':
        return 'bg-emerald-500';
      case 'Good':
        return 'bg-teal-400';
      case 'Satisfactory':
        return 'bg-amber-400';
      default:
        return 'bg-sitra-gray-400';
    }
  };

  const getMissingLabel = (code: MissingCode): string => {
    return missingLabels[code] || code;
  };

  const hasSuggestions = validation?.suggestions && validation.suggestions.length > 0;
  const hasMissing = validation?.missing && validation.missing.length > 0;

  const handleToggleProcess = () => {
    setIsProcessExpanded((prev) => !prev);
  };

  const handleToggleCurrentContent = () => {
    setIsCurrentContentExpanded((prev) => !prev);
  };

  return (
    <aside
      className="animate-fade-in rounded-2xl bg-white border border-sitra-gray-200 shadow-lg overflow-hidden"
      role="complementary"
      aria-label={t.coachFeedback}
    >
      {/* Header */}
      <div className="px-5 py-4 bg-gradient-to-r from-sitra-gray-50 to-white border-b border-sitra-gray-100">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-sitra-black flex items-center justify-center">
              <svg
                className="w-4 h-4 text-white"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"
                />
              </svg>
            </div>
            <h2 className="text-base font-semibold text-sitra-gray-800">
              {t.coachFeedback}
            </h2>
          </div>
          {validation && (
            <div className="flex items-center gap-2">
              {showSlideComplete && (
                <span className="text-caption text-sitra-gray-500 font-medium">
                  {t.slideComplete}
                </span>
              )}
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-small font-medium ${getGradeColor(
                  effectiveGrade
                )}`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${getStatusDotColor(
                    effectiveGrade
                  )} ${effectiveGrade === 'Excellent' ? 'animate-pulse-slow' : ''}`}
                  aria-hidden="true"
                />
                {getGradeLabel(effectiveGrade)}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="p-5 space-y-5 max-h-[calc(100vh-200px)] overflow-y-auto">
        {/* Suggestions as coaching tips */}
        {hasSuggestions && (
          <div>
            <div className="flex items-center gap-2 mb-3">
              <svg
                className="w-4 h-4 text-amber-500"
                fill="currentColor"
                viewBox="0 0 20 20"
                aria-hidden="true"
              >
                <path d="M10 2a6 6 0 00-6 6c0 1.887.87 3.568 2.23 4.668.42.34.77.823.77 1.332v2a2 2 0 002 2h2a2 2 0 002-2v-2c0-.509.35-.992.77-1.332A5.989 5.989 0 0016 8a6 6 0 00-6-6zM8 17v-1h4v1a1 1 0 01-1 1H9a1 1 0 01-1-1z" />
              </svg>
              <h3 className="text-small font-medium text-sitra-gray-700">
                {t.tipsHeader}
              </h3>
            </div>
            <ul className="space-y-2.5">
              {validation?.suggestions.map((suggestion, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 text-small text-sitra-gray-600 animate-fade-in"
                  style={{ animationDelay: `${idx * 50}ms` }}
                >
                  <span
                    className="mt-1.5 w-1.5 h-1.5 rounded-full bg-sitra-gray-400 flex-shrink-0"
                    aria-hidden="true"
                  />
                  <span>{suggestion}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Rewrite prompt if not passing */}
        {validation && !validation.passes_minimum && validation.rewrite_prompt && (
          <div className="p-3 bg-sitra-gray-50 rounded-lg border border-sitra-gray-200">
            <p className="text-small text-sitra-gray-700">
              {validation.rewrite_prompt}
            </p>
          </div>
        )}

        {/* Missing codes as subtle footnote */}
        {hasMissing && (
          <div className="pt-3 border-t border-sitra-gray-100">
            <p className="text-caption text-sitra-gray-500">
              <span className="font-medium">{t.stillMissing}:</span>{' '}
              {validation?.missing.map((code, idx) => (
                <span key={code}>
                  {getMissingLabel(code)}
                  {idx < (validation?.missing.length ?? 0) - 1 && ', '}
                </span>
              ))}
            </p>
          </div>
        )}

        {/* AI Process Info - Collapsible */}
        {processInfo && (
          <div className="pt-3 border-t border-sitra-gray-100">
            <button
              type="button"
              onClick={handleToggleProcess}
              className="flex items-center justify-between w-full text-left text-small font-medium text-sitra-gray-600 hover:text-sitra-gray-800 transition-colors"
              aria-expanded={isProcessExpanded}
            >
              <span className="flex items-center gap-2">
                <svg
                  className="w-4 h-4 text-sitra-gray-400"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
                  />
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                  />
                </svg>
                {t.howAiWorked}
              </span>
              <svg
                className={`w-4 h-4 text-sitra-gray-400 transition-transform ${
                  isProcessExpanded ? 'rotate-180' : ''
                }`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 9l-7 7-7-7"
                />
              </svg>
            </button>

            {isProcessExpanded && (
              <div className="mt-4 space-y-4 animate-fade-in">
                {/* Timeline */}
                <div>
                  <h4 className="text-caption font-medium text-sitra-gray-500 mb-2 uppercase tracking-wide">
                    {t.aiTimeline}
                  </h4>
                  <div className="grid grid-cols-2 gap-2">
                    {processInfo.steps.map((step) => {
                      const label =
                        step.name === 'validate'
                          ? t.aiStepValidate
                          : step.name === 'update'
                          ? t.aiStepUpdate
                          : step.name === 'ask'
                          ? t.aiStepAsk
                          : t.aiStepSave;
                      return (
                        <div
                          key={step.name}
                          className={`flex items-center justify-between rounded-lg border px-2.5 py-1.5 text-caption ${
                            step.status === 'ok'
                              ? 'border-sitra-gray-200 bg-sitra-gray-50'
                              : 'border-sitra-gray-200 bg-white opacity-60'
                          }`}
                        >
                          <span className="text-sitra-gray-700">{label}</span>
                          <span className="text-sitra-gray-400 font-mono">
                            {step.status === 'ok' ? `${step.ms}ms` : '—'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Checklist */}
                {validation && currentChecklist.length > 0 && (
                  <div>
                    <h4 className="text-caption font-medium text-sitra-gray-500 mb-2 uppercase tracking-wide">
                      {t.aiChecklist}
                    </h4>
                    <ul className="space-y-1.5">
                      {currentChecklist.map((item, idx) => {
                        const isMissing = item.missingCodes.some((code) =>
                          missingCodes.includes(code)
                        );
                        const isOk = !isMissing;
                        return (
                          <li key={idx} className="flex items-start gap-2 text-caption">
                            <span
                              className={`mt-0.5 w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-bold flex-shrink-0 ${
                                isOk
                                  ? 'bg-sitra-sage text-sitra-gray-700'
                                  : 'bg-sitra-blush text-sitra-gray-700'
                              }`}
                              aria-hidden="true"
                            >
                              {isOk ? '✓' : '!'}
                            </span>
                            <span className="text-sitra-gray-600">{item.label}</span>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}

                {/* Rationale */}
                <div>
                  <h4 className="text-caption font-medium text-sitra-gray-500 mb-2 uppercase tracking-wide">
                    {t.aiRationale}
                  </h4>
                  <p className="text-caption text-sitra-gray-600 leading-relaxed">
                    {processInfo.rationale}
                  </p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Current Slide Content - Collapsible */}
        {currentSlide && (
          <div className="pt-3 border-t border-sitra-gray-100">
            <button
              type="button"
              onClick={handleToggleCurrentContent}
              className="flex items-center justify-between w-full text-left text-small font-medium text-sitra-gray-600 hover:text-sitra-gray-800 transition-colors"
              aria-expanded={isCurrentContentExpanded}
              aria-controls="ai-sidebar-current-content"
            >
              <span className="flex items-center gap-2">
                <svg
                  className="w-4 h-4 text-sitra-gray-400"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 12h6m-6 4h6m-7 4h8a2 2 0 002-2V6a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z"
                  />
                </svg>
                {t.currentContent}
              </span>
              <svg
                className={`w-4 h-4 text-sitra-gray-400 transition-transform ${
                  isCurrentContentExpanded ? 'rotate-180' : ''
                }`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 9l-7 7-7-7"
                />
              </svg>
            </button>

            {isCurrentContentExpanded && (
              <div
                id="ai-sidebar-current-content"
                className="mt-4 animate-fade-in rounded-xl border border-sitra-gray-200 bg-sitra-gray-50 p-4"
              >
                <div className="space-y-3 text-small">
                  <p className="text-sitra-gray-700">
                    <span className="font-medium text-sitra-gray-500">{t.core}:</span>{' '}
                    {currentSlide.core}
                  </p>

                  <div>
                    <span className="font-medium text-sitra-gray-500">{t.bulletsLabel}:</span>
                    <ul className="list-disc list-inside text-sitra-gray-700 mt-1 ml-1 space-y-0.5">
                      {currentSlide.bullets.map((bullet, idx) => (
                        <li key={idx}>{bullet}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-1.5">
                    <p className="text-sitra-gray-700">
                      <span className="font-medium text-sitra-gray-500">{t.keyMetric}:</span>{' '}
                      {currentSlide.metric.name}
                    </p>
                    <div className="grid grid-cols-2 gap-2 text-caption">
                      <div className="rounded-lg border border-sitra-gray-200 bg-white px-2.5 py-1.5">
                        <span className="text-sitra-gray-500 font-medium">{t.baseline}:</span>{' '}
                        <span className="text-sitra-gray-700">{currentSlide.metric.baseline}</span>
                      </div>
                      <div className="rounded-lg border border-sitra-gray-200 bg-white px-2.5 py-1.5">
                        <span className="text-sitra-gray-500 font-medium">{t.target}:</span>{' '}
                        <span className="text-sitra-gray-700">{currentSlide.metric.target}</span>
                      </div>
                      <div className="rounded-lg border border-sitra-gray-200 bg-white px-2.5 py-1.5">
                        <span className="text-sitra-gray-500 font-medium">{t.timeHorizon}:</span>{' '}
                        <span className="text-sitra-gray-700">{currentSlide.metric.time_horizon}</span>
                      </div>
                      <div className="rounded-lg border border-sitra-gray-200 bg-white px-2.5 py-1.5">
                        <span className="text-sitra-gray-500 font-medium">{t.confidence}:</span>{' '}
                        <span className="text-sitra-gray-700">{currentSlide.metric.confidence}</span>
                      </div>
                    </div>
                  </div>

                  {currentSlide.notes && (
                    <p className="text-sitra-gray-700">
                      <span className="font-medium text-sitra-gray-500">{t.notes}:</span>{' '}
                      {currentSlide.notes}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
};

export default AISidebarPanel;
