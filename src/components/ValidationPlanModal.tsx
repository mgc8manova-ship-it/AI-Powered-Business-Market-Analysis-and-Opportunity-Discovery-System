import React from 'react';
import { CheckCircle2, Loader2, X } from 'lucide-react';
import type { MarketOpportunity, ValidationPlan } from '../types/research.ts';

interface ValidationPlanModalProps {
  opportunity: MarketOpportunity | null;
  plan: ValidationPlan | null;
  isLoading: boolean;
  error: string | null;
  onClose: () => void;
}

export function ValidationPlanModal({
  opportunity,
  plan,
  isLoading,
  error,
  onClose,
}: ValidationPlanModalProps) {
  if (!opportunity) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="validation-plan-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl max-w-3xl w-full max-h-[88vh] flex flex-col overflow-hidden shadow-lg">
        <div className="px-6 py-4 border-b border-slate-200 flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-slate-500">90-Day Opportunity Validation Sprint</p>
            <h2 id="validation-plan-title" className="text-lg font-bold text-slate-900 mt-0.5">
              {opportunity.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close validation plan"
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-6">
          {isLoading && (
            <div className="py-12 flex flex-col items-center justify-center text-center">
              <Loader2 className="w-6 h-6 text-blue-700 animate-spin mb-3" />
              <p className="text-sm font-medium text-slate-900">
                Building 90-day validation experiments and unit economics benchmarks...
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Evaluating pricing sensitivity, CAC channels, and pass/fail thresholds.
              </p>
            </div>
          )}

          {error && !isLoading && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              {error}
            </div>
          )}

          {plan && !isLoading && (
            <>
              <div>
                <h3 className="text-xs font-semibold text-slate-500 mb-1">Core Hypothesis</h3>
                <p className="text-sm text-slate-900 leading-relaxed">{plan.hypothesis}</p>
                <p className="text-xs text-slate-600 mt-2">
                  <span className="font-semibold text-slate-800">Test Audience:</span>{' '}
                  {plan.targetTestAudience}
                </p>
              </div>

              <div className="border-t border-slate-200 pt-5">
                <h3 className="text-xs font-semibold text-slate-500 mb-3">
                  Target Unit Economics Benchmarks
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <div>
                    <div className="text-xs text-slate-500">Target Price</div>
                    <div className="mt-1 text-sm font-mono font-semibold text-slate-900 tabular-nums">
                      {plan.unitEconomicsBenchmark.targetPrice}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">Estimated CAC</div>
                    <div className="mt-1 text-sm font-mono font-semibold text-slate-900 tabular-nums">
                      {plan.unitEconomicsBenchmark.estimatedCac}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">Gross Margin</div>
                    <div className="mt-1 text-sm font-mono font-semibold text-emerald-700 tabular-nums">
                      {plan.unitEconomicsBenchmark.estimatedGrossMargin}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">Payback Window</div>
                    <div className="mt-1 text-sm font-mono font-semibold text-slate-900 tabular-nums">
                      {plan.unitEconomicsBenchmark.paybackWindow}
                    </div>
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-200 pt-5">
                <h3 className="text-xs font-semibold text-slate-500 mb-3">Validation Experiments</h3>
                <div className="divide-y divide-slate-200">
                  {plan.experiments.map((exp, idx) => (
                    <div key={`${exp.weekRange}-${idx}`} className="py-4 first:pt-0 last:pb-0">
                      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-1.5">
                        <h4 className="text-sm font-semibold text-slate-900">
                          0{idx + 1}. {exp.experimentName}
                        </h4>
                        <span className="font-mono text-xs text-slate-500 tabular-nums">
                          {exp.weekRange}
                        </span>
                      </div>
                      <ul className="space-y-1 text-xs text-slate-700 mb-2">
                        {exp.actionSteps.map((step, sIdx) => (
                          <li key={sIdx} className="leading-relaxed">
                            • {step}
                          </li>
                        ))}
                      </ul>
                      <div className="flex items-start gap-2 text-xs text-emerald-800">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                        <span>
                          <span className="font-semibold">Pass Threshold:</span> {exp.passCriteria}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="border-t border-slate-200 pt-4 flex items-center justify-between gap-4">
                <div className="text-xs text-slate-700">
                  <span className="font-semibold text-slate-900">Immediate Next Step:</span>{' '}
                  {plan.immediateNextAction}
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                >
                  Done
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
