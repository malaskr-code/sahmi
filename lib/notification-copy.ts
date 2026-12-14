import type { OccasionId } from "@/lib/occasions";

// Notifications are stored as one short text (max 240 chars). Generated notifications store a
// key plus colon-separated parameters, and are translated when shown:
//   occasion_reminder:<occasionId>:<daysUntil>
//   gift_grew:<ticker>:<quantity>:<percent>:<giftOccasion>:<share|metal>
// Anything else (or a key with bad parameters) is shown as the raw text.

type Lang = "en" | "ar";
type Unit = "share" | "metal";

const copy = {
  en: {
    when: { week: "a week away", soon: "just days away" },
    occasions: {
      ramadan_start: "Ramadan is {when}. Share its blessings with a gift that grows.",
      eid_al_fitr: "Eid al-Fitr is {when}. Send a gift that grows.",
      eid_al_adha: "Eid al-Adha is {when}. Send a gift that grows.",
      national_day: "National Day is {when}. Celebrate with a share in a Kuwaiti company.",
      graduation: "Graduation season is almost here. Give a gift that grows with their future.",
    } satisfies Record<OccasionId, string>,
    grew: "Your gift of {quantity} has grown {percent}% {since}.",
    since: {
      eid: "since Eid", graduation: "since graduation", birthday: "since the birthday",
      newborn: "since the new arrival", wedding: "since the wedding", default: "since you received it",
    } as Record<string, string>,
    metals: { XAU: "gold", XAG: "silver" } as Record<string, string>,
  },
  ar: {
    when: { week: "بعد أسبوع", soon: "بعد أيام قليلة" },
    occasions: {
      ramadan_start: "رمضان {when}. شارك أحبّتك بركته بهدية تنمو معهم.",
      eid_al_fitr: "عيد الفطر {when}. أرسل عيدية تنمو مع الأيام.",
      eid_al_adha: "عيد الأضحى {when}. أرسل عيدية تنمو مع الأيام.",
      national_day: "العيد الوطني {when}. احتفل بإهداء سهم في شركة كويتية.",
      graduation: "موسم التخرج على الأبواب. أهدِ هدية تنمو مع مستقبلهم.",
    } satisfies Record<OccasionId, string>,
    grew: "ارتفعت قيمة هديتك من {quantity} بنسبة {percent}% {since}.",
    since: {
      eid: "منذ العيد", graduation: "منذ التخرج", birthday: "منذ عيد الميلاد",
      newborn: "منذ قدوم المولود", wedding: "منذ الزفاف", default: "منذ استلامها",
    } as Record<string, string>,
    metals: { XAU: "الذهب", XAG: "الفضة" } as Record<string, string>,
  },
};

export function occasionReminderText(id: OccasionId, daysUntil: number) {
  return `occasion_reminder:${id}:${daysUntil}`;
}

export function giftGrewText(input: { ticker: string; quantity: number; percent: number; occasion: string; unit: Unit }) {
  const occasion = input.occasion.replace(/[^a-z_]/gi, "").slice(0, 32) || "general";
  return `gift_grew:${input.ticker.replace(/:/g, "")}:${input.quantity}:${input.percent}:${occasion}:${input.unit}`;
}

function quantityText(lang: Lang, unit: Unit, ticker: string, quantity: number) {
  if (unit === "metal") {
    const metal = copy[lang].metals[ticker] ?? ticker;
    return lang === "ar" ? `${quantity} غرام من ${metal}` : `${quantity} g of ${metal}`;
  }
  if (lang === "en") return `${quantity} ${ticker} ${quantity === 1 ? "share" : "shares"}`;
  if (quantity === 1) return `سهم واحد في ${ticker}`;
  if (quantity === 2) return `سهمين في ${ticker}`;
  if (quantity >= 3 && quantity <= 10) return `${quantity} أسهم في ${ticker}`;
  return `${quantity} سهمًا في ${ticker}`;
}

export function renderNotification(text: string, lang: Lang): string {
  const [key, ...params] = text.split(":");
  const t = copy[lang];
  if (key === "occasion_reminder" && params.length === 2) {
    const [id, days] = params;
    const template = (t.occasions as Record<string, string>)[id];
    const daysUntil = Number(days);
    if (!template || !Number.isInteger(daysUntil)) return text;
    return template.replace("{when}", daysUntil >= 5 ? t.when.week : t.when.soon);
  }
  if (key === "gift_grew" && params.length === 5) {
    const [ticker, quantityParam, percentParam, occasion, unit] = params;
    const quantity = Number(quantityParam);
    const percent = Number(percentParam);
    if (!ticker || !(quantity > 0) || !(percent > 0) || (unit !== "share" && unit !== "metal")) return text;
    return t.grew
      .replace("{quantity}", quantityText(lang, unit, ticker, quantity))
      .replace("{percent}", String(percent))
      .replace("{since}", t.since[occasion] ?? t.since.default);
  }
  return text;
}
