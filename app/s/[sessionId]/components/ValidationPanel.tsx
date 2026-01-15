import { UI_TEXTS, MISSING_CODE_LABELS } from '@/lib/constants';
import type { ValidationResult, Language, MissingCode } from '../types';

interface ValidationPanelProps {
  validation: ValidationResult;
  lang: Language;
  showSlideComplete?: boolean;
}

const ValidationPanel = ({
  validation,
  lang,
  showSlideComplete = false,
}: ValidationPanelProps) => {
  const t = UI_TEXTS[lang];
  const missingLabels = MISSING_CODE_LABELS[lang];

  type ValidationPanelGrade = ValidationResult['grade'] | 'Poor';

  const effectiveGrade: ValidationPanelGrade = validation.passes_minimum
    ? validation.grade
    : 'Poor';

  const getGradeLabel = (grade: ValidationPanelGrade): string => {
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

  const getGradeColor = (grade: ValidationPanelGrade): string => {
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

  const getStatusDotColor = (grade: ValidationPanelGrade): string => {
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

  const hasSuggestions = validation.suggestions.length > 0;
  const hasMissing = validation.missing.length > 0;

  return (
    <div
      className="animate-fade-in rounded-card border border-sitra-gray-200 bg-white p-5 shadow-sm"
      role="region"
      aria-label={t.coachFeedback}
    >
      {/* Header with title and status pill */}
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-base font-medium text-sitra-gray-700">
          {t.coachFeedback}
        </h2>
        <div className="flex items-center gap-2">
          {showSlideComplete && (
            <span className="text-small text-sitra-gray-500 font-medium mr-2">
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
      </div>

      {/* Primary: Suggestions as coaching tips */}
      {hasSuggestions && (
        <div className="mb-5">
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
            {validation.suggestions.map((suggestion, idx) => (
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
      {!validation.passes_minimum && validation.rewrite_prompt && (
        <div className="mb-5 p-3 bg-sitra-gray-50 rounded-lg border border-sitra-gray-200">
          <p className="text-small text-sitra-gray-700">
            {validation.rewrite_prompt}
          </p>
        </div>
      )}

      {/* Secondary: Missing codes as subtle footnote */}
      {hasMissing && (
        <div className="pt-4 border-t border-sitra-gray-100">
          <p className="text-caption text-sitra-gray-500">
            <span className="font-medium">{t.stillMissing}:</span>{' '}
            {validation.missing.map((code, idx) => (
              <span key={code}>
                {getMissingLabel(code)}
                {idx < validation.missing.length - 1 && ', '}
              </span>
            ))}
          </p>
        </div>
      )}
    </div>
  );
};

export default ValidationPanel;
