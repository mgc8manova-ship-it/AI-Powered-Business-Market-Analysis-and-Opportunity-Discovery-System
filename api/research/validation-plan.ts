import type { IncomingMessage, ServerResponse } from 'http';
import { formatApiError, runValidationPlan } from '../../lib/researchService.ts';

interface VercelRequest extends IncomingMessage {
  body?: Record<string, unknown>;
}

async function readJsonBody(req: VercelRequest): Promise<Record<string, unknown>> {
  if (req.body && typeof req.body === 'object') {
    return req.body;
  }
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf-8').trim();
  return raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
}

export default async function handler(req: VercelRequest, res: ServerResponse) {
  res.setHeader('Content-Type', 'application/json');

  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.end(JSON.stringify({ error: 'Method not allowed' }));
    return;
  }

  try {
    const body = await readJsonBody(req);
    const opportunity = body.opportunity as
      | { title?: string; targetSegment?: string; unmetNeed?: string; recommendedOffer?: string }
      | undefined;

    if (!opportunity || !opportunity.title) {
      res.statusCode = 400;
      res.end(JSON.stringify({ error: 'Opportunity details are required to generate a validation plan.' }));
      return;
    }

    const plan = await runValidationPlan({
      reportSummary: typeof body.reportSummary === 'string' ? body.reportSummary : undefined,
      businessIdea: typeof body.businessIdea === 'string' ? body.businessIdea : undefined,
      geography: typeof body.geography === 'string' ? body.geography : undefined,
      opportunity: {
        title: opportunity.title,
        targetSegment: opportunity.targetSegment,
        unmetNeed: opportunity.unmetNeed,
        recommendedOffer: opportunity.recommendedOffer,
      },
    });

    res.statusCode = 200;
    res.end(JSON.stringify({ plan }));
  } catch (err) {
    const { status, message } = formatApiError(err);
    res.statusCode = status;
    res.end(JSON.stringify({ error: message }));
  }
}
