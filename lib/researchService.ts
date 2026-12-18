import { GoogleGenAI } from '@google/genai';

const MODEL_NAME = 'gemini-4-hydrogen';

export interface CitationSource {
  url: string;
  title?: string;
}

export interface AnalyzeMarketInput {
  businessIdea: string;
  industry?: string;
  targetCustomer?: string;
  geography?: string;
  businessStage?: string;
  researchDepth?: string;
  useWebGrounding?: boolean;
}

export interface ValidationPlanInput {
  reportSummary?: string;
  businessIdea?: string;
  geography?: string;
  opportunity: {
    title: string;
    targetSegment?: string;
    unmetNeed?: string;
    recommendedOffer?: string;
  };
}

export interface FollowupInput {
  report?: Record<string, unknown>;
  history?: Array<{ role: string; text: string }>;
  question: string;
  useWebGrounding?: boolean;
}

export function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured. Add your API key in Settings > Secrets (or Vercel Environment Variables) to run live market analysis.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function withRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err: unknown) {
      lastError = err;
      const status =
        typeof err === 'object' && err !== null && 'status' in err
          ? Number((err as { status?: number }).status)
          : 0;
      const isTransient = status === 429 || status === 500 || status === 503 || status === 0;
      if (!isTransient || attempt === maxRetries) {
        throw err;
      }
      const delayMs = 700 * Math.pow(2, attempt);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  throw lastError;
}

export function formatApiError(err: unknown): { status: number; message: string } {
  const rawMessage = err instanceof Error ? err.message : 'Unexpected server error.';
  const status =
    typeof err === 'object' && err !== null && 'status' in err
      ? Number((err as { status?: number }).status)
      : 500;

  if (rawMessage.includes('API_KEY_INVALID') || (status === 400 && rawMessage.toLowerCase().includes('api key'))) {
    return {
      status: 400,
      message: 'Your Gemini API key appears invalid. Please verify it in Settings > Secrets or your deployment environment variables.',
    };
  }
  if (rawMessage.includes('PERMISSION_DENIED') || status === 403) {
    return {
      status: 403,
      message: 'Permission denied for the Gemini API key. Check your key permissions in Settings > Secrets.',
    };
  }
  if (rawMessage.includes('RESOURCE_EXHAUSTED') || status === 429) {
    return {
      status: 429,
      message: 'API rate limit or quota exceeded. Wait a moment and retry, or check your quota in Settings > Secrets.',
    };
  }
  if (status === 503 || rawMessage.toLowerCase().includes('high demand')) {
    return {
      status: 503,
      message: 'The AI model is experiencing temporary high demand. Please retry in a few seconds.',
    };
  }
  return {
    status: status >= 400 && status < 600 ? status : 500,
    message: rawMessage,
  };
}

function parseJsonModelOutput(rawText: string | undefined): Record<string, unknown> {
  const trimmed = (rawText ?? '').trim();
  if (!trimmed) {
    throw new Error('The model returned an empty response. Please try again.');
  }
  const cleaned = trimmed
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();
  return JSON.parse(cleaned) as Record<string, unknown>;
}

export function extractUrlCitations(interaction: {
  steps?: Array<{
    type?: string;
    content?: Array<{
      type?: string;
      annotations?: Array<{
        type?: string;
        url?: string;
        title?: string;
      }>;
    }>;
  }>;
}): CitationSource[] {
  const seen = new Map<string, CitationSource>();
  for (const step of interaction.steps ?? []) {
    if (step.type === 'model_output') {
      for (const block of step.content ?? []) {
        if (block.type === 'text') {
          for (const ann of block.annotations ?? []) {
            if (ann.type === 'url_citation' && ann.url && !seen.has(ann.url)) {
              seen.set(ann.url, { url: ann.url, title: ann.title });
            }
          }
        }
      }
    }
  }
  return Array.from(seen.values());
}

const MARKET_REPORT_SCHEMA = {
  type: 'object',
  properties: {
    reportTitle: { type: 'string', description: 'Concise professional title for the market research report.' },
    executiveSummary: { type: 'string', description: '3-4 sentence executive synthesis of market viability, timing, and strategic angle.' },
    marketVerdict: {
      type: 'object',
      properties: {
        attractiveness: {
          type: 'string',
          enum: ['High Potential', 'Selective Opportunity', 'Crowded / High Friction'],
        },
        rationale: { type: 'string' },
        primaryTailwind: { type: 'string' },
        primaryHeadwind: { type: 'string' },
      },
      required: ['attractiveness', 'rationale', 'primaryTailwind', 'primaryHeadwind'],
    },
    marketSizing: {
      type: 'object',
      properties: {
        tam: {
          type: 'object',
          properties: {
            label: { type: 'string' },
            valueBillions: { type: 'number' },
            displayValue: { type: 'string' },
            methodology: { type: 'string' },
          },
          required: ['label', 'valueBillions', 'displayValue', 'methodology'],
        },
        sam: {
          type: 'object',
          properties: {
            label: { type: 'string' },
            valueBillions: { type: 'number' },
            displayValue: { type: 'string' },
            methodology: { type: 'string' },
          },
          required: ['label', 'valueBillions', 'displayValue', 'methodology'],
        },
        som: {
          type: 'object',
          properties: {
            label: { type: 'string' },
            valueBillions: { type: 'number' },
            displayValue: { type: 'string' },
            methodology: { type: 'string' },
          },
          required: ['label', 'valueBillions', 'displayValue', 'methodology'],
        },
        cagrPercent: { type: 'number' },
        forecastHorizon: { type: 'string' },
        projections: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              year: { type: 'string' },
              marketSizeBillions: { type: 'number' },
              growthRatePercent: { type: 'number' },
              driverNote: { type: 'string' },
            },
            required: ['year', 'marketSizeBillions', 'growthRatePercent', 'driverNote'],
          },
        },
      },
      required: ['tam', 'sam', 'som', 'cagrPercent', 'forecastHorizon', 'projections'],
    },
    demandDrivers: { type: 'array', items: { type: 'string' } },
    entryBarriers: { type: 'array', items: { type: 'string' } },
    customerSegments: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          segmentName: { type: 'string' },
          willingnessToPay: { type: 'string' },
          buyingTrigger: { type: 'string' },
          primaryPainPoint: { type: 'string' },
          acquisitionChannel: { type: 'string' },
        },
        required: ['segmentName', 'willingnessToPay', 'buyingTrigger', 'primaryPainPoint', 'acquisitionChannel'],
      },
    },
    competitors: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          positioning: { type: 'string' },
          pricingModel: { type: 'string' },
          estimatedPricePoint: { type: 'string' },
          marketPresence: { type: 'string', enum: ['Dominant', 'Established', 'Emerging', 'Niche'] },
          threatLevel: { type: 'string', enum: ['High', 'Moderate', 'Low'] },
          keyStrength: { type: 'string' },
          exploitableGap: { type: 'string' },
        },
        required: [
          'name',
          'positioning',
          'pricingModel',
          'estimatedPricePoint',
          'marketPresence',
          'threatLevel',
          'keyStrength',
          'exploitableGap',
        ],
      },
    },
    opportunities: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          title: { type: 'string' },
          targetSegment: { type: 'string' },
          unmetNeed: { type: 'string' },
          estimatedRevenuePotential: { type: 'string' },
          timeToValidation: { type: 'string' },
          entryDifficulty: { type: 'string', enum: ['Low', 'Moderate', 'High'] },
          strategicAdvantage: { type: 'string' },
          recommendedOffer: { type: 'string' },
        },
        required: [
          'id',
          'title',
          'targetSegment',
          'unmetNeed',
          'estimatedRevenuePotential',
          'timeToValidation',
          'entryDifficulty',
          'strategicAdvantage',
          'recommendedOffer',
        ],
      },
    },
    swot: {
      type: 'object',
      properties: {
        strengths: { type: 'array', items: { type: 'string' } },
        weaknesses: { type: 'array', items: { type: 'string' } },
        opportunities: { type: 'array', items: { type: 'string' } },
        threats: { type: 'array', items: { type: 'string' } },
      },
      required: ['strengths', 'weaknesses', 'opportunities', 'threats'],
    },
    risksAndCompliance: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          category: { type: 'string' },
          risk: { type: 'string' },
          severity: { type: 'string', enum: ['High', 'Moderate', 'Low'] },
          mitigation: { type: 'string' },
        },
        required: ['category', 'risk', 'severity', 'mitigation'],
      },
    },
    goToMarketPlan: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          phase: { type: 'string' },
          timeframe: { type: 'string' },
          objective: { type: 'string' },
          tactics: { type: 'array', items: { type: 'string' } },
          successMetric: { type: 'string' },
        },
        required: ['phase', 'timeframe', 'objective', 'tactics', 'successMetric'],
      },
    },
  },
  required: [
    'reportTitle',
    'executiveSummary',
    'marketVerdict',
    'marketSizing',
    'demandDrivers',
    'entryBarriers',
    'customerSegments',
    'competitors',
    'opportunities',
    'swot',
    'risksAndCompliance',
    'goToMarketPlan',
  ],
};

const VALIDATION_PLAN_SCHEMA = {
  type: 'object',
  properties: {
    opportunityTitle: { type: 'string' },
    hypothesis: { type: 'string' },
    targetTestAudience: { type: 'string' },
    unitEconomicsBenchmark: {
      type: 'object',
      properties: {
        targetPrice: { type: 'string' },
        estimatedCac: { type: 'string' },
        estimatedGrossMargin: { type: 'string' },
        paybackWindow: { type: 'string' },
      },
      required: ['targetPrice', 'estimatedCac', 'estimatedGrossMargin', 'paybackWindow'],
    },
    experiments: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          weekRange: { type: 'string' },
          experimentName: { type: 'string' },
          actionSteps: { type: 'array', items: { type: 'string' } },
          passCriteria: { type: 'string' },
        },
        required: ['weekRange', 'experimentName', 'actionSteps', 'passCriteria'],
      },
    },
    immediateNextAction: { type: 'string' },
  },
  required: [
    'opportunityTitle',
    'hypothesis',
    'targetTestAudience',
    'unitEconomicsBenchmark',
    'experiments',
    'immediateNextAction',
  ],
};

export async function runMarketAnalysis(input: AnalyzeMarketInput) {
  const {
    businessIdea,
    industry,
    targetCustomer,
    geography,
    businessStage,
    researchDepth,
    useWebGrounding = true,
  } = input;

  const ai = getAiClient();
  const currentYear = new Date().getFullYear();

  const briefContext = [
    `Business Concept / Expansion Plan: ${businessIdea.trim()}`,
    `Industry / Sector: ${industry?.trim() || 'Infer best-fit industry'}`,
    `Target Customer: ${targetCustomer?.trim() || 'Infer primary B2B/B2C segments'}`,
    `Target Geography: ${geography?.trim() || 'Global / North America'}`,
    `Current Stage: ${businessStage || 'Pre-Launch / Idea'}`,
    `Analysis Depth: ${researchDepth || 'Standard Brief'}`,
    `Reference Year: ${currentYear}`,
  ].join('\n');

  let groundedResearchNotes = '';
  let sources: CitationSource[] = [];

  if (useWebGrounding) {
    try {
      const searchInteraction = await withRetry(() =>
        ai.interactions.create({
          model: MODEL_NAME,
          input: `Conduct live market research for this business brief. Find real market size estimates (TAM/SAM), recent ${currentYear - 1}-${currentYear} industry growth rates (CAGR), 4-6 real existing competitors with current pricing or positioning, emerging consumer/enterprise demand trends, and notable regulatory or operational risks.\n\n${briefContext}`,
          system_instruction:
            'You are a senior market research analyst. Gather factual, current market figures, named competitors, pricing models, and industry dynamics with concrete sources.',
          tools: [{ type: 'google_search' }],
          store: false,
        })
      );

      groundedResearchNotes = searchInteraction.output_text?.trim() || '';
      sources = extractUrlCitations(
        searchInteraction as unknown as Parameters<typeof extractUrlCitations>[0]
      );
    } catch {
      // If search grounding hits a transient issue, continue with structured synthesis rather than blocking the report
      groundedResearchNotes = '';
      sources = [];
    }
  }

  const isDeep = researchDepth === 'Deep Market Audit';
  const synthesisPrompt = [
    'Produce a comprehensive, decision-grade market research report and opportunity discovery analysis for the following brief.',
    '',
    'BUSINESS BRIEF:',
    briefContext,
    groundedResearchNotes
      ? `\nLIVE WEB RESEARCH FINDINGS (use these real figures, competitors, and dynamics wherever applicable):\n${groundedResearchNotes}`
      : '',
    '',
    'REQUIREMENTS:',
    '- Provide realistic, internally consistent TAM, SAM, and SOM estimates in USD billions (e.g. SOM in billions such as 0.045 for $45M) with transparent bottom-up or top-down methodology explanations.',
    `- Include 5 consecutive yearly projections starting from ${currentYear} to ${currentYear + 4} reflecting the stated CAGR.`,
    `- Profile ${isDeep ? '5-6' : '4-5'} real, named competitors in this space (plus realistic pricing models and concrete exploitable product/service gaps).`,
    `- Discover ${isDeep ? '4-5' : '3-4'} distinct high-potential market opportunities or underserved wedge segments.`,
    '- Include 3-4 specific customer segments with realistic willingness-to-pay ranges and acquisition channels.',
    '- Include 3 actionable go-to-market phases (Launch/Validation, Early Growth, Scale) and practical regulatory/operational risk mitigations.',
    '- Never invent fake system scores; keep all prose analytical, crisp, and founder-ready.',
  ].join('\n');

  const structuredInteraction = await withRetry(() =>
    ai.interactions.create({
      model: MODEL_NAME,
      input: synthesisPrompt,
      system_instruction:
        'You are a principal strategy and market intelligence partner advising founders and operators. Return strictly valid JSON conforming to the provided schema.',
      generation_config: {
        thinking_level: isDeep ? 'high' : 'medium',
      },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: MARKET_REPORT_SCHEMA,
      },
      store: false,
    })
  );

  const parsed = parseJsonModelOutput(structuredInteraction.output_text);

  return {
    id: `mra_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    createdAt: new Date().toISOString(),
    query: {
      businessIdea: businessIdea.trim(),
      industry: industry?.trim() || 'General',
      targetCustomer: targetCustomer?.trim() || 'General Market',
      geography: geography?.trim() || 'Global',
      businessStage: businessStage || 'Pre-Launch / Idea',
      researchDepth: researchDepth || 'Standard Brief',
      useWebGrounding: Boolean(useWebGrounding),
    },
    ...parsed,
    sources,
  };
}

export async function runValidationPlan(input: ValidationPlanInput) {
  const { reportSummary, opportunity, geography, businessIdea } = input;
  const ai = getAiClient();

  const prompt = [
    `Business Concept: ${businessIdea || 'Unspecified'}`,
    `Geography: ${geography || 'Global'}`,
    `Report Context: ${reportSummary || ''}`,
    '',
    `Selected Market Opportunity: ${opportunity.title}`,
    `Target Segment: ${opportunity.targetSegment || ''}`,
    `Unmet Need: ${opportunity.unmetNeed || ''}`,
    `Recommended Offer: ${opportunity.recommendedOffer || ''}`,
    '',
    'Create a practical 90-day validation sprint and unit economics benchmark plan for testing this exact opportunity with minimal capital risk.',
  ].join('\n');

  const interaction = await withRetry(() =>
    ai.interactions.create({
      model: MODEL_NAME,
      input: prompt,
      system_instruction:
        'You are a startup venture operator specializing in lean customer discovery, pricing validation, and unit economics. Return strictly valid JSON.',
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: VALIDATION_PLAN_SCHEMA,
      },
      store: false,
    })
  );

  return parseJsonModelOutput(interaction.output_text);
}

export async function streamFollowupAnswer(
  input: FollowupInput,
  onDelta: (text: string) => void,
  onDone: (sources: CitationSource[]) => void
) {
  const { report, history = [], question, useWebGrounding = true } = input;
  const ai = getAiClient();

  const reportContext = report
    ? JSON.stringify({
        reportTitle: report.reportTitle,
        query: report.query,
        executiveSummary: report.executiveSummary,
        marketVerdict: report.marketVerdict,
        marketSizing: report.marketSizing,
        competitors: report.competitors,
        opportunities: report.opportunities,
        customerSegments: report.customerSegments,
      })
    : 'No report context provided.';

  const conversationTurns = (Array.isArray(history) ? history : [])
    .slice(-8)
    .map((msg) => ({
      type: msg.role === 'user' ? ('user_input' as const) : ('model_output' as const),
      content: [{ type: 'text' as const, text: String(msg.text || '') }],
    }));

  const stream = await ai.interactions.create({
    model: MODEL_NAME,
    input: [
      ...conversationTurns,
      {
        type: 'user_input',
        content: [{ type: 'text', text: question.trim() }],
      },
    ],
    system_instruction: [
      'You are an executive market research analyst answering follow-up questions about an active market research report.',
      'Be specific, quantitative when possible, candid about risks, and concise (use clean bullet points or short structured paragraphs).',
      `ACTIVE REPORT CONTEXT:\n${reportContext}`,
    ].join('\n\n'),
    tools: useWebGrounding ? [{ type: 'google_search' }] : undefined,
    stream: true,
    store: false,
  });

  const sourcesMap = new Map<string, CitationSource>();

  for await (const event of stream) {
    if (event.event_type === 'step.delta' && event.delta?.type === 'text' && event.delta.text) {
      onDelta(event.delta.text);
    } else if (event.event_type === 'interaction.completed' && event.interaction) {
      const extracted = extractUrlCitations(
        event.interaction as unknown as Parameters<typeof extractUrlCitations>[0]
      );
      for (const s of extracted) {
        sourcesMap.set(s.url, s);
      }
    }
  }

  onDone(Array.from(sourcesMap.values()));
}
