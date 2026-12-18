import { timingSafeEqual } from "node:crypto";

const json = (res, status, body) => {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  return res.status(status).json(body);
};

const safeEqual = (a, b) => {
  const left = Buffer.from(String(a || ""), "utf8");
  const right = Buffer.from(String(b || ""), "utf8");
  return left.length === right.length && left.length > 0 && timingSafeEqual(left, right);
};

export default async function handler(req, res) {
  if (req.method === "GET") {
    return json(res, 200, {
      configured: Boolean(process.env.OPENAI_API_KEY && process.env.MYSHKA_TRADING_ACCESS_TOKEN),
      modelConfigured: Boolean(process.env.MYSHKA_TRADING_MODEL || "gpt-6.3-astra")
    });
  }
  if (req.method !== "POST") {
    res.setHeader("Allow", "GET, POST");
    return json(res, 405, { ok: false, error: "Method not allowed" });
  }

  const requiredToken = process.env.MYSHKA_TRADING_ACCESS_TOKEN || "";
  if (!requiredToken) return json(res, 503, {
    ok: false, code: "TRADING_ACCESS_NOT_CONFIGURED",
    error: "Сервер ще не налаштований: додай MYSHKA_TRADING_ACCESS_TOKEN у Vercel Environment Variables."
  });
  if (!safeEqual(req.headers["x-myshka-trading-access"], requiredToken)) {
    return json(res, 401, { ok: false, error: "Код доступу неправильний." });
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return json(res, 503, {
    ok: false, code: "OPENAI_KEY_MISSING",
    error: "AI ще не підключений. Додай OPENAI_API_KEY у Vercel Environment Variables."
  });

  const body = typeof req.body === "string"
    ? (() => { try { return JSON.parse(req.body); } catch { return {}; } })()
    : (req.body || {});
  const image = typeof body.image === "string" ? body.image : "";
  const match = image.match(/^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!match) return json(res, 400, { ok: false, error: "Завантаж коректне зображення PNG, JPG або WEBP." });
  if (match[2].length > 4_200_000) return json(res, 413, { ok: false, error: "Зображення завелике. Максимальний розмір — приблизно 3 МБ." });

  const asset = String(body.asset || "").trim().slice(0, 80);
  const timeframe = String(body.timeframe || "Не вказано").slice(0, 20);
  const context = String(body.context || "").trim().slice(0, 500);
  const model = process.env.MYSHKA_TRADING_MODEL || "gpt-6.3-astra";

  const instructions = [
    "Ти MYSHKA TRADING AI — помічник з навчального технічного аналізу скриншотів графіків.",
    "Відповідай українською, зрозуміло й структуровано. Аналізуй ТІЛЬКИ те, що реально видно на зображенні та в описі користувача.",
    "Не вигадуй котирування, ціну, значення індикаторів, таймфрейми, рівні чи назви активів. Якщо елемент нерозбірливий або відсутній — прямо напиши це.",
    "Розділяй спостереження та припущення. Позначай невизначеність і альтернативні сценарії.",
    "Не видавай команду купити/продати, не обіцяй прибуток і не називай імовірність успіху без перевірених даних. Не пропонуй мартингейл, подвоєння ставки чи відіграш.",
    "Не роби висновок про наступний рух ціни як факт. Якщо даних недостатньо, найкращий висновок — утриматися від рішення.",
    "Структура відповіді: 1) Що видно на графіку; 2) Структура/напрямок (або невизначено); 3) Можливі зони підтримки й опору лише якщо їх можна обґрунтувати зображенням; 4) Індикатори та свічки, які можна прочитати; 5) Що підтвердило б або спростувало сценарії; 6) Основні ризики та чого не видно на скриншоті.",
    "Наприкінці додай: «Це навчальний аналіз зображення, а не фінансова порада чи сигнал для угоди. Модель може помилятися.»"
  ].join("\n");

  const userText = [
    "Актив (зі слів користувача): " + (asset || "не вказано"),
    "Таймфрейм (зі слів користувача): " + timeframe,
    "Додатковий контекст: " + (context || "не надано"),
    "Проаналізуй прикріплений скриншот за заданою структурою. Не домислюй дані."
  ].join("\n");

  try {
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        "Authorization": "Bearer " + apiKey,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model,
        reasoning: { effort: "medium" },
        max_output_tokens: 1400,
        instructions,
        input: [{
          role: "user",
          content: [
            { type: "input_text", text: userText },
            { type: "input_image", image_url: image, detail: "high" }
          ]
        }]
      }),
      signal: AbortSignal.timeout(55000)
    });

    if (!response.ok) {
      let providerPayload = {};
      try { providerPayload = await response.json(); } catch {}
      const providerError = providerPayload?.error || {};
      const code = typeof providerError.code === "string"
        ? providerError.code.replace(/[^a-zA-Z0-9_.-]/g, "").slice(0, 80)
        : "";
      if (response.status === 401 || response.status === 403) {
        return json(res, 502, { ok: false, error: "OpenAI відхилив ключ або доступ до моделі. Перевір API key та доступ до вибраної моделі.", providerStatus: response.status, providerCode: code || null });
      }
      if (response.status === 429) {
        return json(res, 429, { ok: false, error: "Ліміт або баланс OpenAI API вичерпано. Перевір білінг і ліміти.", providerCode: code || null });
      }
      return json(res, 502, { ok: false, error: "Сервіс AI повернув помилку. Перевір налаштування моделі та спробуй пізніше.", providerStatus: response.status, providerCode: code || null });
    }

    const data = await response.json();
    const analysis = typeof data.output_text === "string"
      ? data.output_text.trim()
      : (data.output || []).flatMap(item => item.content || []).filter(item => item.type === "output_text").map(item => item.text).join("\n").trim();
    if (!analysis) return json(res, 502, { ok: false, error: "AI повернув порожню відповідь." });
    return json(res, 200, { ok: true, analysis, model, disclaimer: true });
  } catch {
    return json(res, 502, { ok: false, error: "Не вдалося з'єднатися з AI. Спробуй ще раз." });
  }
}
