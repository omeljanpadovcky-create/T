# MYSHKA TRADING AI

A chart screenshot-analysis mini app at `/trading-ai/`.

## What it does
- Accepts PNG, JPEG, or WEBP chart screenshots (about 3 MB maximum).
- Sends the image to the existing APINEX OpenAI-compatible API from a server-side Vercel Function.
- Uses the existing `APINEX_API_KEY`, `JEV_APINEX_MODEL`, and `JEV_ACCESS_TOKEN` project secrets where available.
- Returns structured Ukrainian-language educational analysis of visible candles, market structure, support/resistance, indicators, alternative scenarios, uncertainty, and risks.
- Does not connect to a broker account or execute trades.

## Vercel environment
The API reuses existing project variables:
- `APINEX_API_KEY` — APINEX credential (server-side only).
- `JEV_ACCESS_TOKEN` — existing private MYSHKA access token.
- `JEV_APINEX_MODEL` — optional model override; fallback is `gpt-6-astra` (must support image input on APINEX).

For a preview deployment, the same existing access token must be available to the Preview environment as well. Do not add API credentials to browser code or commit them.

## Endpoint
- `GET /api/trading/analyze` — non-secret configuration status.
- `POST /api/trading/analyze` — authenticated screenshot analysis.

## Limitations
Image interpretation can be wrong, especially with cropped charts, small labels, or missing context. This is educational analysis, not financial advice or a trading signal. Never use it as the sole basis for a financial decision.
