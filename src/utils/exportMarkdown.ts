import type { MarketResearchReport } from '../types/research.ts';

export function exportReportAsMarkdown(report: MarketResearchReport): void {
  const lines: string[] = [
    `# ${report.reportTitle}`,
    '',
    `Generated: ${new Date(report.createdAt).toLocaleDateString()} | Industry: ${report.query.industry} | Geography: ${report.query.geography} | Stage: ${report.query.businessStage}`,
    '',
    '## Executive Summary',
    report.executiveSummary,
    '',
    `**Market Verdict:** ${report.marketVerdict.attractiveness}`,
    `- Rationale: ${report.marketVerdict.rationale}`,
    `- Primary Tailwind: ${report.marketVerdict.primaryTailwind}`,
    `- Primary Headwind: ${report.marketVerdict.primaryHeadwind}`,
    '',
    '## Market Sizing & Projections',
    `- **TAM:** ${report.marketSizing.tam.displayValue} — ${report.marketSizing.tam.methodology}`,
    `- **SAM:** ${report.marketSizing.sam.displayValue} — ${report.marketSizing.sam.methodology}`,
    `- **SOM:** ${report.marketSizing.som.displayValue} — ${report.marketSizing.som.methodology}`,
    `- **CAGR (${report.marketSizing.forecastHorizon}):** ${report.marketSizing.cagrPercent}%`,
    '',
    '| Year | Market Size ($B) | Growth (%) | Key Driver |',
    '| --- | ---: | ---: | --- |',
    ...report.marketSizing.projections.map(
      (p) => `| ${p.year} | $${p.marketSizeBillions.toFixed(2)}B | ${p.growthRatePercent.toFixed(1)}% | ${p.driverNote} |`
    ),
    '',
    '## Competitive Landscape',
    '| Competitor | Positioning | Pricing | Presence | Threat | Exploitable Gap |',
    '| --- | --- | --- | --- | --- | --- |',
    ...report.competitors.map(
      (c) =>
        `| ${c.name} | ${c.positioning} | ${c.estimatedPricePoint} (${c.pricingModel}) | ${c.marketPresence} | ${c.threatLevel} | ${c.exploitableGap} |`
    ),
    '',
    '## Discovered Market Opportunities',
    ...report.opportunities.flatMap((o, idx) => [
      `### ${idx + 1}. ${o.title}`,
      `- Target Segment: ${o.targetSegment}`,
      `- Unmet Need: ${o.unmetNeed}`,
      `- Revenue Potential: ${o.estimatedRevenuePotential} | Time to Validation: ${o.timeToValidation} | Difficulty: ${o.entryDifficulty}`,
      `- Recommended Offer: ${o.recommendedOffer}`,
      '',
    ]),
    '## SWOT Analysis',
    `- **Strengths:** ${report.swot.strengths.join('; ')}`,
    `- **Weaknesses:** ${report.swot.weaknesses.join('; ')}`,
    `- **Opportunities:** ${report.swot.opportunities.join('; ')}`,
    `- **Threats:** ${report.swot.threats.join('; ')}`,
    '',
    '## Go-To-Market Roadmap',
    ...report.goToMarketPlan.flatMap((g) => [
      `### ${g.phase} (${g.timeframe})`,
      `- Objective: ${g.objective}`,
      `- Tactics: ${g.tactics.join(' | ')}`,
      `- Success Metric: ${g.successMetric}`,
      '',
    ]),
  ];

  if (report.sources.length > 0) {
    lines.push('## Grounded Web Sources');
    for (const s of report.sources) {
      lines.push(`- [${s.title || s.url}](${s.url})`);
    }
  }

  const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  const safeName = report.reportTitle
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 60);
  anchor.href = url;
  anchor.download = `${safeName || 'market-research-report'}.md`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
