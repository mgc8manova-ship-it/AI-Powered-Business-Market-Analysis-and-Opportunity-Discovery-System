import type { IncomingMessage, ServerResponse } from 'http';
import { formatApiError, streamFollowupAnswer } from '../../lib/researchService.ts';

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
  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'Method not allowed' }));
    return;
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  try {
    const body = await readJsonBody(req);
    const question = body.question;

    if (!question || typeof question !== 'string' || !question.trim()) {
      res.write(`data: ${JSON.stringify({ type: 'error', error: 'Question cannot be empty.' })}\n\n`);
      res.end();
      return;
    }

    await streamFollowupAnswer(
      {
        report: body.report as Record<string, unknown> | undefined,
        history: body.history as Array<{ role: string; text: string }> | undefined,
        question,
        useWebGrounding: body.useWebGrounding !== false,
      },
      (text) => {
        res.write(`data: ${JSON.stringify({ type: 'delta', text })}\n\n`);
      },
      (sources) => {
        res.write(`data: ${JSON.stringify({ type: 'done', sources })}\n\n`);
      }
    );

    res.end();
  } catch (err) {
    const { message } = formatApiError(err);
    res.write(`data: ${JSON.stringify({ type: 'error', error: message })}\n\n`);
    res.end();
  }
}
