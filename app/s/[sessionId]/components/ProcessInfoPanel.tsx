import { UI_TEXTS } from '@/lib/constants';
import type { ProcessInfo, ChecklistItem, MissingCode, Language } from '../types';

interface ProcessInfoPanelProps {
  processInfo: ProcessInfo;
  currentChecklist: ChecklistItem[];
  missingCodes: MissingCode[];
  hasValidation: boolean;
  lang: Language;
}

const ProcessInfoPanel = ({
  processInfo,
  currentChecklist,
  missingCodes,
  hasValidation,
  lang,
}: ProcessInfoPanelProps) => {
  const t = UI_TEXTS[lang];

  return (
    <details className="bg-sitra-white border border-sitra-gray-200 rounded-card p-5 animate-fade-in">
      <summary className="cursor-pointer text-small font-medium text-sitra-gray-700 focus:outline-none focus:ring-2 focus:ring-sitra-black focus:ring-offset-2 focus:ring-offset-sitra-white rounded-button px-2 py-1 -mx-2 -my-1">
        {t.howAiWorked}
      </summary>
      <div className="mt-4 space-y-5">
        {/* Timeline */}
        <div>
          <h3 className="text-small font-medium text-sitra-gray-500 mb-2 uppercase tracking-wide">
            {t.aiTimeline}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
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
                  className={`flex items-center justify-between rounded-input border px-3 py-2 text-small ${
                    step.status === 'ok'
                      ? 'border-sitra-gray-200 bg-sitra-gray-50'
                      : 'border-sitra-gray-200 bg-white opacity-60'
                  }`}
                >
                  <span className="text-sitra-gray-700">{label}</span>
                  <span className="text-sitra-gray-500 font-mono">
                    {step.status === 'ok' ? `${step.ms}ms` : '—'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Checklist */}
        {hasValidation && (
          <div>
            <h3 className="text-small font-medium text-sitra-gray-500 mb-2 uppercase tracking-wide">
              {t.aiChecklist}
            </h3>
            <ul className="space-y-2">
              {currentChecklist.map((item, idx) => {
                const isMissing = item.missingCodes.some((code) => missingCodes.includes(code));
                const isOk = !isMissing;
                return (
                  <li key={idx} className="flex items-start gap-3 text-small">
                    <span
                      className={`mt-0.5 w-5 h-5 rounded-full flex items-center justify-center text-caption font-bold ${
                        isOk ? 'bg-sitra-sage text-sitra-gray-700' : 'bg-sitra-blush text-sitra-gray-700'
                      }`}
                      aria-hidden="true"
                    >
                      {isOk ? '✓' : '!'}
                    </span>
                    <span className="text-sitra-gray-700">{item.label}</span>
                  </li>
                );
              })}
            </ul>
            {missingCodes.length > 0 && (
              <div className="mt-3 text-caption text-sitra-gray-500">
                <span className="font-medium">{t.missing}:</span> {missingCodes.join(', ')}
              </div>
            )}
          </div>
        )}

        {/* Rationale */}
        <div>
          <h3 className="text-small font-medium text-sitra-gray-500 mb-2 uppercase tracking-wide">
            {t.aiRationale}
          </h3>
          <p className="text-small text-sitra-gray-700 leading-relaxed">
            {processInfo.rationale}
          </p>
        </div>

        {/* Diff */}
        {processInfo.diff && (
          <div>
            <h3 className="text-small font-medium text-sitra-gray-500 mb-2 uppercase tracking-wide">
              {t.aiDiff}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-card border border-sitra-gray-200 bg-white p-4">
                <div className="text-caption font-semibold text-sitra-gray-500 mb-2 uppercase tracking-wide">
                  {t.aiBefore}
                </div>
                {processInfo.diff.before ? (
                  <div className="space-y-3 text-small">
                    <div>
                      <div className="text-caption text-sitra-gray-500 mb-1">{t.core}</div>
                      <div className="text-sitra-gray-700">{processInfo.diff.before.core}</div>
                    </div>
                    <div>
                      <div className="text-caption text-sitra-gray-500 mb-1">Bullets</div>
                      <ul className="list-disc list-inside text-sitra-gray-700">
                        {processInfo.diff.before.bullets.map((b, i) => (
                          <li key={i}>{b}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <div className="text-caption text-sitra-gray-500 mb-1">{t.keyMetric}</div>
                      <div className="text-sitra-gray-700">
                        {processInfo.diff.before.metric.name} ({processInfo.diff.before.metric.confidence})
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-small text-sitra-gray-500">—</div>
                )}
              </div>
              <div className="rounded-card border border-sitra-gray-200 bg-sitra-gray-50 p-4">
                <div className="text-caption font-semibold text-sitra-gray-500 mb-2 uppercase tracking-wide">
                  {t.aiAfter}
                </div>
                <div className="space-y-3 text-small">
                  <div>
                    <div className="text-caption text-sitra-gray-500 mb-1">{t.core}</div>
                    <div className="text-sitra-gray-700">{processInfo.diff.after.core}</div>
                  </div>
                  <div>
                    <div className="text-caption text-sitra-gray-500 mb-1">Bullets</div>
                    <ul className="list-disc list-inside text-sitra-gray-700">
                      {processInfo.diff.after.bullets.map((b, i) => (
                        <li key={i}>{b}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <div className="text-caption text-sitra-gray-500 mb-1">{t.keyMetric}</div>
                    <div className="text-sitra-gray-700">
                      {processInfo.diff.after.metric.name} ({processInfo.diff.after.metric.confidence})
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </details>
  );
};

export default ProcessInfoPanel;
