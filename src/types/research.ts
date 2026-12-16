export type BusinessStage =
  | 'Pre-Launch / Idea'
  | 'Early Traction / Seed'
  | 'Expansion / New Geography'
  | 'Product Line Extension';

export type ResearchDepth = 'Standard Brief' | 'Deep Market Audit';

export interface ResearchQuery {
  businessIdea: string;
  industry: string;
  targetCustomer: string;
  geography: string;
  businessStage: BusinessStage;
  researchDepth: ResearchDepth;
  useWebGrounding: boolean;
}

export interface GroundedSource {
  url: string;
  title?: string;
}

export interface MarketMetric {
  label: string;
  valueBillions: number;
  displayValue: string;
  methodology: string;
}

export interface YearlyProjection {
  year: string;
  marketSizeBillions: number;
  growthRatePercent: number;
  driverNote: string;
}

export interface CompetitorProfile {
  name: string;
  positioning: string;
  pricingModel: string;
  estimatedPricePoint: string;
  marketPresence: 'Dominant' | 'Established' | 'Emerging' | 'Niche';
  threatLevel: 'High' | 'Moderate' | 'Low';
  keyStrength: string;
  exploitableGap: string;
}

export interface MarketOpportunity {
  id: string;
  title: string;
  targetSegment: string;
  unmetNeed: string;
  estimatedRevenuePotential: string;
  timeToValidation: string;
  entryDifficulty: 'Low' | 'Moderate' | 'High';
  strategicAdvantage: string;
  recommendedOffer: string;
}

export interface CustomerSegment {
  segmentName: string;
  willingnessToPay: string;
  buyingTrigger: string;
  primaryPainPoint: string;
  acquisitionChannel: string;
}

export interface GoToMarketPhase {
  phase: string;
  timeframe: string;
  objective: string;
  tactics: string[];
  successMetric: string;
}

export interface RegulatoryOrRiskItem {
  category: string;
  risk: string;
  severity: 'High' | 'Moderate' | 'Low';
  mitigation: string;
}

export interface MarketSizing {
  tam: MarketMetric;
  sam: MarketMetric;
  som: MarketMetric;
  cagrPercent: number;
  forecastHorizon: string;
  projections: YearlyProjection[];
}

export interface MarketResearchReport {
  id: string;
  createdAt: string;
  query: ResearchQuery;
  reportTitle: string;
  executiveSummary: string;
  marketVerdict: {
    attractiveness: 'High Potential' | 'Selective Opportunity' | 'Crowded / High Friction';
    rationale: string;
    primaryTailwind: string;
    primaryHeadwind: string;
  };
  marketSizing: MarketSizing;
  demandDrivers: string[];
  entryBarriers: string[];
  customerSegments: CustomerSegment[];
  competitors: CompetitorProfile[];
  opportunities: MarketOpportunity[];
  swot: {
    strengths: string[];
    weaknesses: string[];
    opportunities: string[];
    threats: string[];
  };
  risksAndCompliance: RegulatoryOrRiskItem[];
  goToMarketPlan: GoToMarketPhase[];
  sources: GroundedSource[];
}

export interface ValidationPlan {
  opportunityTitle: string;
  hypothesis: string;
  targetTestAudience: string;
  unitEconomicsBenchmark: {
    targetPrice: string;
    estimatedCac: string;
    estimatedGrossMargin: string;
    paybackWindow: string;
  };
  experiments: Array<{
    weekRange: string;
    experimentName: string;
    actionSteps: string[];
    passCriteria: string;
  }>;
  immediateNextAction: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  sources?: GroundedSource[];
  timestamp: string;
}
