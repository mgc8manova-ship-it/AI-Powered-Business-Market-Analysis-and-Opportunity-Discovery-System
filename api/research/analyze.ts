import type { IncomingMessage, ServerResponse } from 'http';
import { formatApiError, runMarketAnalysis } from '../../lib/researchService.ts';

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
    const businessIdea = body.businessIdea;

    if (!businessIdea || typeof businessIdea !== 'string' || businessIdea.trim().length < 5) {
      res.statusCode = 400;
      res.end(
        JSON.stringify({
          error: 'Please describe your business idea or expansion plan in at least a few words.',
        })
      );
      return;
    }

    const report = await runMarketAnalysis({
      businessIdea,
      industry: typeof body.industry === 'string' ? body.industry : undefined,
      targetCustomer: typeof body.targetCustomer === 'string' ? body.targetCustomer : undefined,
      geography: typeof body.geography === 'string' ? body.geography : undefined,
      businessStage: typeof body.businessStage === 'string' ? body.businessStage : undefined,
      researchDepth: typeof body.researchDepth === 'string' ? body.researchDepth : undefined,
      useWebGrounding: body.useWebGrounding !== false,
    });

    res.statusCode = 200;
    res.end(JSON.stringify({ report }));
  } catch (err) {
    const { status, message } = formatApiError(err);
    res.statusCode = status;
    res.end(JSON.stringify({ error: message }));
  }
}
