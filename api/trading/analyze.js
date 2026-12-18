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
  const apiKey = process.env.APINEX_API_KEY || "";
  const accessToken = process.env.JEV_ACCESS_TOKEN || process.env.MYSHKA_TRADING_ACCESS_TOKEN || "";
  const model = process.env.JEV_APINEX_MODEL || process.env.MYSHKA_TRADING_MODEL || "gpt-6-astra";

  if (req.method === "GET") {
    return json(res, 200, {
      configured: Boolean(apiKey && accessToken),
      provider: "APINEX",
      modelConfigured: Boolean(model)
    });
  }
  if (req.method !== "POST") {
    res.setHeader("Allow", "GET, POST");
    return json(res, 405, { ok: false, error: "Method not allowed" });
  }
  if (!accessToken) return json(res, 503, {
    ok: false, code: "TRADING_ACCESS_NOT_CONFIGURED",
    error: "Не знайдено наявний токен доступу MYSHKA у Vercel."
  });
  if (!safeEqual(req.headers["x-myshka-trading-access"], accessToken)) {
    return json(res, 401, { ok: false, error: "Код доступу неправильний." });
  }
  if (!apiKey) return json(res, 503, {
    ok: false, code: "APINEX_KEY_MISSING",
    error: "APINEX_API_KEY не налаштований у Vercel."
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

  const instructions = [
    "Ти MYSHKA TRADING AI — професійний помічник з навчального технічного аналізу скриншотів графіків.",
    "Відповідай українською, зрозуміло й структуровано. Аналізуй лише те, що реально видно на зображенні та в описі.",
    "Не вигадуй котирування, ціну, значення індикаторів, таймфрейми, рівні чи назви активів. Якщо елемент нерозбірливий — прямо скажи.",
    "Розділяй факти, інтерпретацію та припущення. Вказуй альтернативні сценарії та рівень впевненості якісно, без вигаданих відсотків.",
    "Визначай тренд і структуру (HH/HL або LH/LL, якщо можна підтвердити), свічкові формації, підтримку/опір, імпульс/консолідацію, індикатори та можливі зони ліквідності лише коли вони чітко видимі.",
    "Для кожного сценарію поясни умову підтвердження та скасування. Якщо даних мало або графік неоднозначний — рекомендуй не поспішати з угодою.",
    "Не видавай наказ купити/продати, не обіцяй прибуток, не вигадуй ймовірність успіху. Не пропонуй мартингейл, подвоєння ставки чи відіграш.",
    "Структура: 1) короткий висновок; 2) що видно; 3) тренд і ринкова структура; 4) рівні/зони; 5) індикатори та свічки; 6) сценарій вгору і вниз з підтвердженням/скасуванням; 7) ризики та чого не видно.",
    "Наприкінці додай: «Це навчальний аналіз зображення, а не фінансова порада чи сигнал для угоди. Модель може помилятися.»"
  ].join("\n");

  const userText = [
    "Актив: " + (asset || "не вказано"),
    "Таймфрейм: " + timeframe,
    "Додатковий контекст: " + (context || "не надано"),
    "Проаналізуй скриншот максимально уважно. Не домислюй відсутні дані."
  ].join("\n");

  try {
    const response = await fetch("https://api.apinex.bond/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": "Bearer " + apiKey,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model,
        max_tokens: 1800,
        temperature: 0.2,
        messages: [
          { role: "system", content: instructions },
          { role: "user", content: [
            { type: "text", text: userText },
            { type: "image_url", image_url: { url: image, detail: "high" } }
          ]}
        ]
      }),
      signal: AbortSignal.timeout(55000)
    });

    if (!response.ok) {
      let payload = {};
      try { payload = await response.json(); } catch {}
      const providerError = payload?.error || {};
      const providerCode = typeof providerError.code === "string"
        ? providerError.code.replace(/[^a-zA-Z0-9_.-]/g, "").slice(0, 80)
        : "";
      if (response.status === 401 || response.status === 403) {
        return json(res, 502, { ok: false, error: "APINEX відхилив ключ або доступ до моделі. Перевір ключ і доступ.", providerStatus: response.status, providerCode: providerCode || null });
      }
      if (response.status === 429) {
        return json(res, 429, { ok: false, error: "Вичерпано ліміт або баланс APINEX. Перевір баланс і ліміти.", providerCode: providerCode || null });
      }
      return json(res, 502, { ok: false, error: "APINEX повернув помилку. Перевір вибрану модель.", providerStatus: response.status, providerCode: providerCode || null });
    }

    const data = await response.json();
    const message = data.choices?.[0]?.message?.content;
    const analysis = typeof message === "string"
      ? message.trim()
      : Array.isArray(message) ? message.filter(x => x.type === "text").map(x => x.text).join("\n").trim() : "";
    if (!analysis) return json(res, 502, { ok: false, error: "AI повернув порожню відповідь." });
    return json(res, 200, { ok: true, analysis, model, provider: "APINEX", disclaimer: true });
  } catch {
    return json(res, 502, { ok: false, error: "Не вдалося з'єднатися з APINEX. Спробуй ще раз." });
  }
}
