import React, { useState } from 'react';
import { ArrowRight, Globe, Search, Sparkles } from 'lucide-react';
import type { BusinessStage, ResearchDepth, ResearchQuery } from '../types/research.ts';

interface ResearchBriefFormProps {
  onSubmit: (query: ResearchQuery) => void;
  isLoading: boolean;
  loadingStepLabel: string;
  errorMessage: string | null;
}

const BUSINESS_STAGES: BusinessStage[] = [
  'Pre-Launch / Idea',
  'Early Traction / Seed',
  'Expansion / New Geography',
  'Product Line Extension',
];

const STARTER_TEMPLATES: Array<{
  title: string;
  subtitle: string;
  query: Omit<ResearchQuery, 'useWebGrounding' | 'researchDepth'>;
}> = [
  {
    title: 'AI Compliance Copilot for Independent Freight Fleets',
    subtitle: 'B2B Logistics SaaS · United States',
    query: {
      businessIdea:
        'A lightweight AI compliance and ELD audit copilot for independent trucking fleets (5 to 50 trucks) that automates DOT safety filings, driver qualification renewals, and CSA score monitoring.',
      industry: 'Logistics & Fleet Management Software',
      targetCustomer: 'Independent US motor carriers and fleet safety managers (5–50 power units)',
      geography: 'United States',
      businessStage: 'Pre-Launch / Idea',
    },
  },
  {
    title: 'Functional Matcha & Adaptogen Ready-to-Drink Brand',
    subtitle: 'CPG Beverage · North America',
    query: {
      businessIdea:
        'A zero-sugar, ceremonial-grade sparkling matcha and L-theanine functional beverage positioned for knowledge workers and specialty grocers as a jitter-free afternoon coffee alternative.',
      industry: 'Functional Beverages & CPG',
      targetCustomer: 'Urban professionals ages 24–42 shopping at specialty grocers and online DTC',
      geography: 'United States & Canada',
      businessStage: 'Early Traction / Seed',
    },
  },
  {
    title: 'Modular Acoustic Pods for Mid-Market Hybrid Offices',
    subtitle: 'Commercial Interiors · Western Europe',
    query: {
      businessIdea:
        'Subscription-based, flat-pack modular soundproof video-call booths for 25–200 person companies downsizing or reconfiguring open-plan offices without long-term capex.',
      industry: 'Commercial Office Furniture & Workplace Tech',
      targetCustomer: 'Workplace operations leads at mid-market tech and consulting firms',
      geography: 'United Kingdom & Germany',
      businessStage: 'Expansion / New Geography',
    },
  },
];

export function ResearchBriefForm({
  onSubmit,
  isLoading,
  loadingStepLabel,
  errorMessage,
}: ResearchBriefFormProps) {
  const [businessIdea, setBusinessIdea] = useState('');
  const [industry, setIndustry] = useState('');
  const [targetCustomer, setTargetCustomer] = useState('');
  const [geography, setGeography] = useState('United States');
  const [businessStage, setBusinessStage] = useState<BusinessStage>('Pre-Launch / Idea');
  const [researchDepth, setResearchDepth] = useState<ResearchDepth>('Standard Brief');
  const [useWebGrounding, setUseWebGrounding] = useState(true);

  const handleApplyTemplate = (template: (typeof STARTER_TEMPLATES)[number]) => {
    setBusinessIdea(template.query.businessIdea);
    setIndustry(template.query.industry);
    setTargetCustomer(template.query.targetCustomer);
    setGeography(template.query.geography);
    setBusinessStage(template.query.businessStage);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!businessIdea.trim() || isLoading) return;
    onSubmit({
      businessIdea,
      industry,
      targetCustomer,
      geography,
      businessStage,
      researchDepth,
      useWebGrounding,
    });
  };

  return (
    <div className="max-w-5xl mx-auto px-6 py-8">
      <div className="mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
          Analyze market conditions before you launch or expand
        </h1>
        <p className="mt-2 text-sm sm:text-base text-slate-600 max-w-2xl leading-relaxed">
          Describe your business concept, target customer, and region to generate live TAM/SAM/SOM sizing,
          competitor benchmarks, underserved opportunity wedges, and a phased go-to-market plan.
        </p>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          <span className="font-semibold">Analysis Error:</span> {errorMessage}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 space-y-6"
        >
          <div>
            <label
              htmlFor="business-idea"
              className="block text-sm font-semibold text-slate-900 mb-1.5"
            >
              Business Concept or Expansion Plan
            </label>
            <textarea
              id="business-idea"
              rows={4}
              required
              value={businessIdea}
              onChange={(e) => setBusinessIdea(e.target.value)}
              placeholder="Example: A B2B preventive HVAC maintenance subscription for independent medical and dental clinics in Texas, bundling IoT sensor alerts with guaranteed 4-hour technician dispatch..."
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="industry" className="block text-sm font-semibold text-slate-900 mb-1.5">
                Industry / Sector
              </label>
              <input
                id="industry"
                type="text"
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                placeholder="e.g., Healthcare Facilities, FinTech, CPG"
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
              />
            </div>

            <div>
              <label htmlFor="geography" className="block text-sm font-semibold text-slate-900 mb-1.5">
                Target Geography
              </label>
              <input
                id="geography"
                type="text"
                value={geography}
                onChange={(e) => setGeography(e.target.value)}
                placeholder="e.g., United States, DACH Region, Singapore"
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="target-customer"
              className="block text-sm font-semibold text-slate-900 mb-1.5"
            >
              Target Customer Profile
            </label>
            <input
              id="target-customer"
              type="text"
              value={targetCustomer}
              onChange={(e) => setTargetCustomer(e.target.value)}
              placeholder="e.g., Multi-site dental practice owners with 3–15 operatories"
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
            />
          </div>

          <div>
            <span className="block text-sm font-semibold text-slate-900 mb-2">Business Stage</span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {BUSINESS_STAGES.map((stage) => {
                const active = businessStage === stage;
                return (
                  <button
                    key={stage}
                    type="button"
                    onClick={() => setBusinessStage(stage)}
                    className={`px-3 py-2 text-left text-xs font-medium rounded-lg border transition-colors whitespace-nowrap truncate ${
                      active
                        ? 'border-blue-700 bg-blue-50 text-blue-900'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {stage}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex flex-wrap items-center gap-4">
              <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg">
                {(['Standard Brief', 'Deep Market Audit'] as ResearchDepth[]).map((depth) => {
                  const active = researchDepth === depth;
                  return (
                    <button
                      key={depth}
                      type="button"
                      onClick={() => setResearchDepth(depth)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {depth}
                    </button>
                  );
                })}
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={useWebGrounding}
                  onChange={(e) => setUseWebGrounding(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-700"
                />
                <Globe className="w-3.5 h-3.5 text-slate-500" />
                <span>Live Web Search Grounding</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={isLoading || businessIdea.trim().length < 5}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
            >
              {isLoading ? (
                <>
                  <Search className="w-4 h-4 animate-spin" />
                  <span>Analyzing Market...</span>
                </>
              ) : (
                <>
                  <span>Run Market Analysis</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>

          {isLoading && (
            <div className="rounded-lg border border-blue-200 bg-blue-50/60 p-4 space-y-2">
              <div className="flex items-center justify-between text-xs font-medium text-blue-900">
                <span>{loadingStepLabel}</span>
                <span className="font-mono text-blue-700">Live Synthesis</span>
              </div>
              <div className="w-full h-1.5 bg-blue-100 rounded-full overflow-hidden">
                <div className="h-full bg-blue-700 rounded-full animate-pulse w-2/3" />
              </div>
            </div>
          )}
        </form>

        <aside className="lg:col-span-4 space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex items-center gap-2 mb-1">
              <Sparkles className="w-4 h-4 text-blue-700" />
              <h2 className="text-sm font-semibold text-slate-900">Starter Research Briefs</h2>
            </div>
            <p className="text-xs text-slate-500 mb-4">
              Load an example scenario to inspect or customize before running a live analysis.
            </p>
            <div className="divide-y divide-slate-100">
              {STARTER_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.title}
                  type="button"
                  onClick={() => handleApplyTemplate(tpl)}
                  className="w-full py-3 text-left group first:pt-1 last:pb-1"
                >
                  <div className="text-sm font-medium text-slate-900 group-hover:text-blue-700 transition-colors">
                    {tpl.title}
                  </div>
                  <div className="mt-0.5 text-xs text-slate-500">{tpl.subtitle}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <h3 className="text-xs font-semibold text-slate-900 mb-2">What Each Report Covers</h3>
            <ul className="space-y-2 text-xs text-slate-600">
              <li>01. TAM / SAM / SOM sizing and 5-year CAGR forecast</li>
              <li>02. Named competitor pricing, positioning, and gaps</li>
              <li>03. Underserved opportunity wedges with 90-day tests</li>
              <li>04. Customer willingness-to-pay and acquisition channels</li>
              <li>05. SWOT, regulatory friction, and phased GTM plan</li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
