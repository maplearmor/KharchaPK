import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

function extractJsonObject(raw: string): Record<string, unknown> | null {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  try {
    const parsed = JSON.parse(candidate);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
  } catch {
    // Fallback: slice outermost JSON object
  }
  const start = candidate.indexOf('{');
  const end = candidate.lastIndexOf('}');
  if (start >= 0 && end > start) {
    try {
      const parsed = JSON.parse(candidate.slice(start, end + 1));
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
    } catch {
      return null;
    }
  }
  return null;
}

function toFinitePositive(val: unknown): number | null {
  const num = typeof val === 'number' ? val : Number(String(val ?? '').replace(/[^0-9.-]/g, ''));
  return Number.isFinite(num) && num > 0 ? num : null;
}

function toFiniteNumber(val: unknown): number | null {
  const num = typeof val === 'number' ? val : Number(String(val ?? '').replace(/[^0-9.-]/g, ''));
  return Number.isFinite(num) ? num : null;
}

function safeHttpUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

async function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/market-rates', async (req, res) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'Market sync requires GEMINI_API_KEY configured in Settings > Secrets.',
      });
      return;
    }

    const rawSymbols: unknown = req.body?.symbols;
    const symbols = Array.isArray(rawSymbols)
      ? Array.from(
          new Set(
            rawSymbols
              .map((s) => String(s ?? '').trim().toUpperCase().replace(/[^A-Z0-9.-]/g, ''))
              .filter((s) => s.length > 0 && s.length <= 12)
          )
        ).slice(0, 15)
      : [];

    const tickerList = symbols.length > 0 ? symbols.join(', ') : 'MEBL, LUCK, SYS, ENGRO';

    const prompt = [
      'Use Google Search to fetch the latest REAL Pakistani market data as of today:',
      '1. Current 24K gold rate per tola in Pakistan (PKR).',
      '2. Current silver rate per tola in Pakistan (PKR).',
      `3. Latest Pakistan Stock Exchange (PSX) share prices in PKR and daily/recent change % for these tickers: ${tickerList}.`,
      '4. Last 6 monthly approximate 24K gold rates per tola in Pakistan (PKR), ordered oldest to newest.',
      '5. Last 6 monthly approximate KSE-100 index closing levels, ordered oldest to newest.',
      '6. Brief 1-sentence market summary (gold and PSX context).',
      '',
      'Respond ONLY with a single valid JSON object matching this exact structure (no extra commentary, no markdown):',
      '{',
      '  "asOfDate": "YYYY-MM-DD",',
      '  "goldPerTolaPkr": 0,',
      '  "silverPerTolaPkr": 0,',
      '  "kse100Current": 0,',
      '  "stocks": [{ "symbol": "MEBL", "pricePkr": 0, "changePct": 0 }],',
      '  "goldHistory6m": [{ "month": "Jul", "ratePerTolaPkr": 0 }],',
      '  "kse100History6m": [{ "month": "Jul", "indexValue": 0 }],',
      '  "summaryNote": ""',
      '}',
      'Use real searched values only. Keep month labels short (3 letters like Jul, Aug, Sep, Oct, Nov, Dec).',
    ].join('\n');

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: prompt,
        tools: [{ type: 'google_search' }],
        store: false,
      });

      const outputText = interaction.output_text ?? '';
      const parsed = extractJsonObject(outputText);
      if (!parsed) {
        res.status(502).json({
          error: 'Could not parse live market rates from search response. Please retry.',
        });
        return;
      }

      const sourcesMap = new Map<string, { url: string; title?: string }>();
      for (const step of interaction.steps ?? []) {
        if (step.type === 'model_output') {
          for (const block of step.content ?? []) {
            if (block.type === 'text') {
              for (const ann of block.annotations ?? []) {
                if (ann.type === 'url_citation' && ann.url) {
                  const safeUrl = safeHttpUrl(ann.url);
                  if (safeUrl && !sourcesMap.has(safeUrl)) {
                    sourcesMap.set(safeUrl, { url: safeUrl, title: ann.title });
                  }
                }
              }
            }
          }
        }
      }

      const goldPerTolaPkr = toFinitePositive(parsed.goldPerTolaPkr);
      const silverPerTolaPkr = toFinitePositive(parsed.silverPerTolaPkr);
      const kse100Current = toFinitePositive(parsed.kse100Current);

      const stocksRaw = Array.isArray(parsed.stocks) ? parsed.stocks : [];
      const stocks = stocksRaw
        .map((item) => {
          const obj = item as Record<string, unknown>;
          const symbol = String(obj.symbol ?? '').trim().toUpperCase();
          const pricePkr = toFinitePositive(obj.pricePkr);
          const changePct = toFiniteNumber(obj.changePct);
          if (!symbol || !pricePkr) return null;
          return {
            symbol,
            pricePkr: Math.round(pricePkr * 100) / 100,
            changePct: changePct !== null ? Math.round(changePct * 100) / 100 : undefined,
          };
        })
        .filter((s): s is { symbol: string; pricePkr: number; changePct: number | undefined } => s !== null);

      const goldHistoryRaw = Array.isArray(parsed.goldHistory6m) ? parsed.goldHistory6m : [];
      const goldHistory6m = goldHistoryRaw
        .map((item) => {
          const obj = item as Record<string, unknown>;
          const month = String(obj.month ?? '').trim().slice(0, 8);
          const ratePerTolaPkr = toFinitePositive(obj.ratePerTolaPkr);
          if (!month || !ratePerTolaPkr) return null;
          return { month, ratePerTolaPkr: Math.round(ratePerTolaPkr) };
        })
        .filter((p): p is { month: string; ratePerTolaPkr: number } => p !== null);

      const kseHistoryRaw = Array.isArray(parsed.kse100History6m) ? parsed.kse100History6m : [];
      const kse100History6m = kseHistoryRaw
        .map((item) => {
          const obj = item as Record<string, unknown>;
          const month = String(obj.month ?? '').trim().slice(0, 8);
          const indexValue = toFinitePositive(obj.indexValue);
          if (!month || !indexValue) return null;
          return { month, indexValue: Math.round(indexValue) };
        })
        .filter((p): p is { month: string; indexValue: number } => p !== null);

      res.json({
        asOfDate: typeof parsed.asOfDate === 'string' && parsed.asOfDate ? parsed.asOfDate : new Date().toISOString().slice(0, 10),
        syncedAt: new Date().toISOString(),
        goldPerTolaPkr: goldPerTolaPkr ? Math.round(goldPerTolaPkr) : null,
        silverPerTolaPkr: silverPerTolaPkr ? Math.round(silverPerTolaPkr) : null,
        kse100Current: kse100Current ? Math.round(kse100Current) : null,
        stocks,
        goldHistory6m,
        kse100History6m,
        summaryNote: typeof parsed.summaryNote === 'string' ? parsed.summaryNote.slice(0, 260) : '',
        sources: Array.from(sourcesMap.values()).slice(0, 6),
      });
    } catch {
      res.status(502).json({ error: 'Unable to fetch live market rates right now. Please retry later.' });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`KharchaPK server running on http://0.0.0.0:${PORT}`);
  });
}

createApp();
