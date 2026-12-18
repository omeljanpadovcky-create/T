# MYSHKA TRADING AI

A separate screenshot-analysis mini app in this repository.

## What it does
- Accepts one PNG, JPEG, or WEBP chart screenshot.
- Sends the image to the OpenAI Responses API from a server-side Vercel Function.
- Returns an educational Ukrainian-language description of visible candles, trend structure, possible support/resistance areas, readable indicators, uncertainty, and risks.
- Does not connect to a broker account, execute trades, or provide guaranteed signals.

## Vercel setup
The app is served at `/trading-ai/`. The API endpoint is `/api/trading/analyze`.

Set these Environment Variables in the Vercel project connected to this repository:
- `OPENAI_API_KEY` — secret API key from the OpenAI Platform. Never put it in browser code or commit it.
- `MYSHKA_TRADING_ACCESS_TOKEN` — a long random password used to protect the analysis endpoint. The user enters this in the app.
- `MYSHKA_TRADING_MODEL` — optional; defaults to `gpt-6.3-astra`. The selected model must be enabled for the API project.

Redeploy after adding or changing Environment Variables. ChatGPT subscriptions do not include API usage; API calls are billed separately by OpenAI. Image input and generated output both count toward usage.

## Local development
The static page can be opened directly for layout review, but image analysis requires the deployed serverless endpoint and the environment variables above.

## Limitations
Screenshot interpretation can be wrong, especially with small labels, cropped charts, unusual colors, or missing price/time context. The response is educational analysis, not financial advice or an instruction to trade. Never use it as the sole basis for a financial decision.
