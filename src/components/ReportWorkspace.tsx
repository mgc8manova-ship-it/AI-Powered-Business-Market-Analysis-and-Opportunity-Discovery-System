import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Download,
  ExternalLink,
  Printer,
  Search,
  ShieldAlert,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import type {
  ChatMessage,
  MarketOpportunity,
  MarketResearchReport,
  ValidationPlan,
} from '../types/research.ts';
import { exportReportAsMarkdown } from '../utils/exportMarkdown.ts';
import { AnalystChatPanel } from './AnalystChatPanel.tsx';
import { MarketSizingCharts } from './MarketSizingCharts.tsx';
import { ValidationPlanModal } from './ValidationPlanModal.tsx';

type ReportTab =
  | 'overview'
  | 'competitors'
  | 'opportunities'
  | 'swot'
  | 'gtm'
  | 'analyst';

interface ReportWorkspaceProps {
  report: MarketResearchReport;
  chatMessages: ChatMessage[];
  onChatMessagesChange: (messages: ChatMessage[]) => void;
  onNewBrief: () => void;
}

export function ReportWorkspace({
  report,
  chatMessages,
  onChatMessagesChange,
  onNewBrief,
}: ReportWorkspaceProps) {
  const [activeTab, setActiveTab] = useState<ReportTab>('overview');
  const [competitorSearch, setCompetitorSearch] = useState('');
  const [threatFilter, setThreatFilter] = useState<'All' | 'High' | 'Moderate' | 'Low'>('All');

  const [selectedOpportunity, setSelectedOpportunity] = useState<MarketOpportunity | null>(null);
  const [validationPlansByOpp, setValidationPlansByOpp] = useState<Record<string, ValidationPlan>>({});
  const [isPlanLoading, setIsPlanLoading] = useState(false);
  const [planError, setPlanError] = useState<string | null>(null);

  const filteredCompetitors = useMemo(() => {
    const q = competitorSearch.trim().toLowerCase();
    return report.competitors.filter((c) => {
      const matchesThreat = threatFilter === 'All' || c.threatLevel === threatFilter;
      const matchesText =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.positioning.toLowerCase().includes(q) ||
        c.exploitableGap.toLowerCase().includes(q);
      return matchesThreat && matchesText;
    });
  }, [report.competitors, competitorSearch, threatFilter]);

  const handleOpenValidationPlan = async (opp: MarketOpportunity) => {
    setSelectedOpportunity(opp);
    setPlanError(null);

    if (validationPlansByOpp[opp.id]) {
      return;
    }

    setIsPlanLoading(true);
    try {
      const response = await fetch('/api/research/validation-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reportSummary: report.executiveSummary,
          businessIdea: report.query.businessIdea,
          geography: report.query.geography,
          opportunity: opp,
        }),
      });
      const rawText = await response.text();
      let data: { plan?: ValidationPlan; error?: string } = {};
      try {
        data = rawText ? (JSON.parse(rawText) as typeof data) : {};
      } catch {
        throw new Error(
          response.status === 404
            ? 'Validation API endpoint not found (404). Ensure /api routes are deployed.'
            : `Unexpected server response (${response.status}).`
        );
      }
      if (!response.ok || !data.plan) {
        throw new Error(data.error || 'Could not generate validation plan.');
      }
      const plan = data.plan;
      setValidationPlansByOpp((prev) => ({ ...prev, [opp.id]: plan }));
    } catch (err) {
      setPlanError(err instanceof Error ? err.message : 'Failed to build validation plan.');
    } finally {
      setIsPlanLoading(false);
    }
  };

  const verdictColorClass =
    report.marketVerdict.attractiveness === 'High Potential'
      ? 'text-emerald-700'
      : report.marketVerdict.attractiveness === 'Selective Opportunity'
      ? 'text-amber-700'
      : 'text-red-700';

  const tabs: Array<{ id: ReportTab; label: string }> = [
    { id: 'overview', label: 'Overview & Sizing' },
    { id: 'competitors', label: `Competitors (${report.competitors.length})` },
    { id: 'opportunities', label: `Opportunities (${report.opportunities.length})` },
    { id: 'swot', label: 'SWOT & Risks' },
    { id: 'gtm', label: 'Go-To-Market' },
    { id: 'analyst', label: 'Analyst Q&A' },
  ];

  return (
    <div className="max-w-6xl mx-auto px-6 py-7 space-y-6">
      {/* Header & Unboxed Metadata */}
      <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4 border-b border-slate-200 pb-6">
        <div className="space-y-2 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span>{report.query.industry}</span>
            <span aria-hidden="true">·</span>
            <span>{report.query.geography}</span>
            <span aria-hidden="true">·</span>
            <span>{report.query.businessStage}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {new Date(report.createdAt).toLocaleDateString()}
            </span>
            {report.sources.length > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span>{report.sources.length} web sources cited</span>
              </>
            )}
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
            {report.reportTitle}
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">{report.executiveSummary}</p>
        </div>

        <div className="flex items-center gap-2 shrink-0 no-print">
          <button
            type="button"
            onClick={() => exportReportAsMarkdown(report)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export (.md)</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print</span>
          </button>
          <button
            type="button"
            onClick={onNewBrief}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
          >
            <span>New Brief</span>
          </button>
        </div>
      </div>

      {/* Segmented Workspace Navigation */}
      <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto no-print">
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab 1: Overview & Market Sizing */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* 4-Column KPI & Verdict Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs text-slate-500">Market Verdict</div>
              <div className={`mt-1 text-base font-bold ${verdictColorClass}`}>
                {report.marketVerdict.attractiveness}
              </div>
              <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                {report.marketVerdict.rationale}
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs text-slate-500">Obtainable Market (SOM)</div>
              <div className="mt-1 text-xl font-mono font-bold text-slate-900 tabular-nums">
                {report.marketSizing.som.displayValue}
              </div>
              <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                Out of {report.marketSizing.sam.displayValue} SAM ({report.marketSizing.cagrPercent.toFixed(1)}% CAGR)
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <TrendingUp className="w-3.5 h-3.5 text-emerald-700" />
                <span>Primary Tailwind</span>
              </div>
              <p className="mt-1.5 text-xs font-medium text-slate-800 leading-relaxed">
                {report.marketVerdict.primaryTailwind}
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <TrendingDown className="w-3.5 h-3.5 text-amber-700" />
                <span>Primary Headwind</span>
              </div>
              <p className="mt-1.5 text-xs font-medium text-slate-800 leading-relaxed">
                {report.marketVerdict.primaryHeadwind}
              </p>
            </div>
          </div>

          <MarketSizingCharts sizing={report.marketSizing} />

          {/* Demand Drivers & Entry Barriers */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <h3 className="text-sm font-semibold text-slate-900 mb-3">Key Demand Drivers</h3>
              <ul className="divide-y divide-slate-100 text-sm text-slate-700">
                {report.demandDrivers.map((driver, idx) => (
                  <li key={idx} className="py-2.5 first:pt-0 last:pb-0 leading-relaxed">
                    <span className="font-mono text-xs text-slate-400 mr-2">0{idx + 1}.</span>
                    {driver}
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <h3 className="text-sm font-semibold text-slate-900 mb-3">Market Entry Barriers</h3>
              <ul className="divide-y divide-slate-100 text-sm text-slate-700">
                {report.entryBarriers.map((barrier, idx) => (
                  <li key={idx} className="py-2.5 first:pt-0 last:pb-0 leading-relaxed">
                    <span className="font-mono text-xs text-slate-400 mr-2">0{idx + 1}.</span>
                    {barrier}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Target Customer Segments Table */}
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <h3 className="text-sm font-semibold text-slate-900 mb-4">
              Target Customer Segments & Willingness to Pay
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-slate-500 border-b border-slate-200">
                    <th className="py-2 text-left font-semibold">Segment</th>
                    <th className="py-2 pl-4 text-left font-semibold">Primary Pain Point</th>
                    <th className="py-2 pl-4 text-left font-semibold">Buying Trigger</th>
                    <th className="py-2 pl-4 text-left font-semibold">Top Channel</th>
                    <th className="py-2 pl-4 text-right font-semibold">Willingness to Pay</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {report.customerSegments.map((seg, idx) => (
                    <tr key={idx} className="hover:bg-slate-50 transition-colors">
                      <td className="py-3 font-semibold text-slate-900">{seg.segmentName}</td>
                      <td className="py-3 pl-4 text-slate-700 max-w-xs">{seg.primaryPainPoint}</td>
                      <td className="py-3 pl-4 text-slate-700 max-w-xs">{seg.buyingTrigger}</td>
                      <td className="py-3 pl-4 text-slate-700">{seg.acquisitionChannel}</td>
                      <td className="py-3 pl-4 text-right font-mono font-medium text-slate-900 tabular-nums whitespace-nowrap">
                        {seg.willingnessToPay}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Grounded Web Citations */}
          {report.sources.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <h3 className="text-sm font-semibold text-slate-900 mb-2">
                Grounded Web Research Sources
              </h3>
              <p className="text-xs text-slate-500 mb-3">
                Live web references retrieved during market synthesis.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {report.sources.map((src) => (
                  <a
                    key={src.url}
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-slate-200 hover:border-blue-700 hover:bg-slate-50 text-xs text-slate-700 transition-colors"
                  >
                    <span className="truncate font-medium">{src.title || src.url}</span>
                    <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Competitive Landscape */}
      {activeTab === 'competitors' && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Competitive Matrix</h2>
              <p className="text-xs text-slate-500">
                Benchmark pricing models, positioning strengths, and exploitable product gaps.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={competitorSearch}
                  onChange={(e) => setCompetitorSearch(e.target.value)}
                  placeholder="Filter competitors..."
                  className="pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none"
                />
              </div>

              <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg">
                {(['All', 'High', 'Moderate', 'Low'] as const).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setThreatFilter(lvl)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      threatFilter === lvl
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {lvl === 'All' ? 'All Threats' : `${lvl}`}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-slate-500 border-b border-slate-200">
                  <th className="py-2.5 text-left font-semibold">Competitor</th>
                  <th className="py-2.5 pl-4 text-left font-semibold">Positioning</th>
                  <th className="py-2.5 pl-4 text-left font-semibold">Presence</th>
                  <th className="py-2.5 pl-4 text-right font-semibold">Est. Pricing</th>
                  <th className="py-2.5 pl-4 text-left font-semibold">Threat</th>
                  <th className="py-2.5 pl-4 text-left font-semibold">Key Strength</th>
                  <th className="py-2.5 pl-4 text-left font-semibold">Exploitable Gap</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredCompetitors.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-500">
                      No competitors match your current search or threat filter.
                    </td>
                  </tr>
                ) : (
                  filteredCompetitors.map((comp, idx) => {
                    const threatColor =
                      comp.threatLevel === 'High'
                        ? 'text-red-700'
                        : comp.threatLevel === 'Moderate'
                        ? 'text-amber-700'
                        : 'text-emerald-700';
                    return (
                      <tr key={`${comp.name}-${idx}`} className="hover:bg-slate-50 transition-colors align-top">
                        <td className="py-3.5 font-semibold text-slate-900 whitespace-nowrap">
                          {comp.name}
                        </td>
                        <td className="py-3.5 pl-4 text-slate-700 min-w-[170px]">{comp.positioning}</td>
                        <td className="py-3.5 pl-4 text-slate-600 whitespace-nowrap">{comp.marketPresence}</td>
                        <td className="py-3.5 pl-4 text-right font-mono text-slate-900 tabular-nums whitespace-nowrap">
                          <div>{comp.estimatedPricePoint}</div>
                          <div className="text-[11px] font-sans text-slate-500">{comp.pricingModel}</div>
                        </td>
                        <td className={`py-3.5 pl-4 font-semibold whitespace-nowrap ${threatColor}`}>
                          {comp.threatLevel} Threat
                        </td>
                        <td className="py-3.5 pl-4 text-slate-700 min-w-[180px]">{comp.keyStrength}</td>
                        <td className="py-3.5 pl-4 text-slate-900 font-medium min-w-[200px]">
                          {comp.exploitableGap}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 3: Opportunity Discovery */}
      {activeTab === 'opportunities' && (
        <div className="space-y-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Discovered Market Opportunities
            </h2>
            <p className="text-xs text-slate-500">
              Underserved wedges identified from competitor gaps and customer pain points. Click any opportunity to build a 90-day validation sprint.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {report.opportunities.map((opp, idx) => {
              const difficultyColor =
                opp.entryDifficulty === 'Low'
                  ? 'text-emerald-700'
                  : opp.entryDifficulty === 'Moderate'
                  ? 'text-amber-700'
                  : 'text-red-700';

              return (
                <div
                  key={opp.id || idx}
                  className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono">0{idx + 1}</span>
                      <span aria-hidden="true">·</span>
                      <span>{opp.targetSegment}</span>
                      <span aria-hidden="true">·</span>
                      <span className={`font-medium ${difficultyColor}`}>
                        {opp.entryDifficulty} Entry Friction
                      </span>
                    </div>

                    <h3 className="text-lg font-bold text-slate-900 leading-snug">{opp.title}</h3>

                    <p className="text-sm text-slate-600 leading-relaxed">{opp.unmetNeed}</p>

                    <div className="border-t border-slate-100 pt-3 space-y-2 text-xs">
                      <div>
                        <span className="font-semibold text-slate-800">Recommended Offer: </span>
                        <span className="text-slate-600">{opp.recommendedOffer}</span>
                      </div>
                      <div>
                        <span className="font-semibold text-slate-800">Strategic Advantage: </span>
                        <span className="text-slate-600">{opp.strategicAdvantage}</span>
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-slate-100 pt-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="text-xs text-slate-600 font-mono tabular-nums">
                      <span className="font-semibold text-slate-900">{opp.estimatedRevenuePotential}</span>
                      <span className="mx-1.5 text-slate-300">|</span>
                      <span>{opp.timeToValidation} validation</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => void handleOpenValidationPlan(opp)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
                    >
                      <span>90-Day Validation Plan</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab 4: SWOT & Risks */}
      {activeTab === 'swot' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex items-center gap-2 mb-3">
                <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                <h3 className="text-sm font-semibold text-slate-900">Strengths</h3>
              </div>
              <ul className="space-y-2 text-sm text-slate-700">
                {report.swot.strengths.map((item, i) => (
                  <li key={i} className="leading-relaxed">• {item}</li>
                ))}
              </ul>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex items-center gap-2 mb-3">
                <AlertTriangle className="w-4 h-4 text-amber-700" />
                <h3 className="text-sm font-semibold text-slate-900">Weaknesses</h3>
              </div>
              <ul className="space-y-2 text-sm text-slate-700">
                {report.swot.weaknesses.map((item, i) => (
                  <li key={i} className="leading-relaxed">• {item}</li>
                ))}
              </ul>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex items-center gap-2 mb-3">
                <TrendingUp className="w-4 h-4 text-blue-700" />
                <h3 className="text-sm font-semibold text-slate-900">External Opportunities</h3>
              </div>
              <ul className="space-y-2 text-sm text-slate-700">
                {report.swot.opportunities.map((item, i) => (
                  <li key={i} className="leading-relaxed">• {item}</li>
                ))}
              </ul>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex items-center gap-2 mb-3">
                <ShieldAlert className="w-4 h-4 text-red-700" />
                <h3 className="text-sm font-semibold text-slate-900">Market Threats</h3>
              </div>
              <ul className="space-y-2 text-sm text-slate-700">
                {report.swot.threats.map((item, i) => (
                  <li key={i} className="leading-relaxed">• {item}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <h3 className="text-sm font-semibold text-slate-900 mb-4">
              Regulatory, Operational & Execution Risks
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-slate-500 border-b border-slate-200">
                    <th className="py-2 text-left font-semibold">Category</th>
                    <th className="py-2 pl-4 text-left font-semibold">Severity</th>
                    <th className="py-2 pl-4 text-left font-semibold">Risk Description</th>
                    <th className="py-2 pl-4 text-left font-semibold">Recommended Mitigation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {report.risksAndCompliance.map((r, idx) => {
                    const sevColor =
                      r.severity === 'High'
                        ? 'text-red-700'
                        : r.severity === 'Moderate'
                        ? 'text-amber-700'
                        : 'text-emerald-700';
                    return (
                      <tr key={idx} className="hover:bg-slate-50 align-top">
                        <td className="py-3 font-semibold text-slate-900 whitespace-nowrap">
                          {r.category}
                        </td>
                        <td className={`py-3 pl-4 font-semibold whitespace-nowrap ${sevColor}`}>
                          {r.severity} Risk
                        </td>
                        <td className="py-3 pl-4 text-slate-700 min-w-[200px]">{r.risk}</td>
                        <td className="py-3 pl-4 text-slate-700 min-w-[220px]">{r.mitigation}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 5: Go-To-Market Plan */}
      {activeTab === 'gtm' && (
        <div className="space-y-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Phased Go-To-Market Roadmap</h2>
            <p className="text-xs text-slate-500">
              Sequenced launch milestones designed to validate demand before scaling customer acquisition spend.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {report.goToMarketPlan.map((phase, idx) => (
              <div
                key={idx}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-blue-700">
                      Phase 0{idx + 1}
                    </span>
                    <span className="font-mono text-xs text-slate-500 tabular-nums">
                      {phase.timeframe}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900">{phase.phase}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{phase.objective}</p>
                  <div className="border-t border-slate-100 pt-3">
                    <div className="text-xs font-semibold text-slate-800 mb-2">Key Tactics</div>
                    <ul className="space-y-1.5 text-xs text-slate-700">
                      {phase.tactics.map((t, tIdx) => (
                        <li key={tIdx} className="leading-relaxed">
                          • {t}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="border-t border-slate-100 pt-3 text-xs">
                  <span className="font-semibold text-slate-800">Target Milestone: </span>
                  <span className="text-emerald-800 font-medium">{phase.successMetric}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 6: Interactive Market Analyst Q&A */}
      {activeTab === 'analyst' && (
        <AnalystChatPanel
          report={report}
          messages={chatMessages}
          onMessagesChange={onChatMessagesChange}
        />
      )}

      <ValidationPlanModal
        opportunity={selectedOpportunity}
        plan={selectedOpportunity ? validationPlansByOpp[selectedOpportunity.id] ?? null : null}
        isLoading={isPlanLoading}
        error={planError}
        onClose={() => setSelectedOpportunity(null)}
      />
    </div>
  );
}
