import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  formatApiError,
  runMarketAnalysis,
  runValidationPlan,
  streamFollowupAnswer,
} from './lib/researchService.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/research/analyze', async (req, res) => {
    try {
      const {
        businessIdea,
        industry,
        targetCustomer,
        geography,
        businessStage,
        researchDepth,
        useWebGrounding = true,
      } = req.body ?? {};

      if (!businessIdea || typeof businessIdea !== 'string' || businessIdea.trim().length < 5) {
        res.status(400).json({
          error: 'Please describe your business idea or expansion plan in at least a few words.',
        });
        return;
      }

      const report = await runMarketAnalysis({
        businessIdea,
        industry,
        targetCustomer,
        geography,
        businessStage,
        researchDepth,
        useWebGrounding,
      });

      res.json({ report });
    } catch (err) {
      const { status, message } = formatApiError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/research/validation-plan', async (req, res) => {
    try {
      const { reportSummary, opportunity, geography, businessIdea } = req.body ?? {};
      if (!opportunity || !opportunity.title) {
        res
          .status(400)
          .json({ error: 'Opportunity details are required to generate a validation plan.' });
        return;
      }

      const plan = await runValidationPlan({
        reportSummary,
        opportunity,
        geography,
        businessIdea,
      });

      res.json({ plan });
    } catch (err) {
      const { status, message } = formatApiError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/research/followup', async (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    try {
      const { report, history = [], question, useWebGrounding = true } = req.body ?? {};
      if (!question || typeof question !== 'string' || !question.trim()) {
        res.write(`data: ${JSON.stringify({ type: 'error', error: 'Question cannot be empty.' })}\n\n`);
        res.end();
        return;
      }

      await streamFollowupAnswer(
        {
          report,
          history,
          question,
          useWebGrounding,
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
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Market Research Assistant server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
