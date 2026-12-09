import { F as P, S as PS } from "./templates/provisional-tenancy";
import { F as T, S as TS } from "./templates/tenancy-agreement";

const MONTHS: Record<string, number> = {
  jan: 1,
  january: 1,
  feb: 2,
  february: 2,
  mar: 3,
  march: 3,
  apr: 4,
  april: 4,
  may: 5,
  jun: 6,
  june: 6,
  jul: 7,
  july: 7,
  aug: 8,
  august: 8,
  sep: 9,
  sept: 9,
  september: 9,
  oct: 10,
  october: 10,
  nov: 11,
  november: 11,
  dec: 12,
  december: 12,
};

const MONTH_NAMES = [
  "",
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const USES: { id: string; pattern: RegExp }[] = [
  { id: TS.useOffice, pattern: /office|辦公室|办公室|寫字樓|写字楼/i },
  { id: TS.useShop, pattern: /shop|retail|商店|店舖|店铺|商舖|商铺|舖位|铺位/i },
  { id: TS.useIndustrial, pattern: /industrial|工業|工业|工廈|工厦|工廠|工厂|工場|工场/i },
  { id: TS.useResidential, pattern: /residential|住宅|住用/i },
  { id: TS.useCommercial, pattern: /commercial|商業|商业|商用/i },
];

type DateParts = { year: string; month: string; day: string };

function text(values: Record<string, string>, id: string) {
  return (values[id] ?? "").trim();
}

function struck(strikes: Record<string, boolean>, id: string) {
  return strikes[id] === true;
}

/** The option left unstruck, once the user has actually crossed something out. */
function kept(strikes: Record<string, boolean>, options: string[]) {
  if (!options.some((id) => struck(strikes, id))) return null;
  const active = options.filter((id) => !struck(strikes, id));
  return active.length === 1 ? active[0] : null;
}

function dateParts(year: number, month: number, day: number): DateParts | null {
  if (!Number.isInteger(year) || year < 1900 || year > 2100) return null;
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  return { year: String(year), month: String(month), day: String(day) };
}

export function parseDate(raw: string): DateParts | null {
  const value = raw.trim().replace(/,/g, " ").replace(/\s+/g, " ");
  if (!value) return null;

  let match = value.match(/^(\d{4})\s*年\s*(\d{1,2})\s*月\s*(\d{1,2})\s*日?$/);
  if (match) return dateParts(Number(match[1]), Number(match[2]), Number(match[3]));

  match = value.match(/^(\d{4})[./-](\d{1,2})[./-](\d{1,2})$/);
  if (match) return dateParts(Number(match[1]), Number(match[2]), Number(match[3]));

  match = value.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
  if (match) {
    let day = Number(match[1]);
    let month = Number(match[2]);
    if (month > 12 && day <= 12) [day, month] = [month, day];
    return dateParts(Number(match[3]), month, day);
  }

  match = value.match(/^(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]+)\s+(\d{4})$/);
  if (match) {
    const month = MONTHS[match[2].toLowerCase()];
    if (month) return dateParts(Number(match[3]), month, Number(match[1]));
  }

  match = value.match(/^([A-Za-z]+)\s+(\d{1,2})(?:st|nd|rd|th)?\s+(\d{4})$/);
  if (match) {
    const month = MONTHS[match[1].toLowerCase()];
    if (month) return dateParts(Number(match[3]), month, Number(match[2]));
  }

  return null;
}

function englishDate(parts: DateParts) {
  return `${parts.day} ${MONTH_NAMES[Number(parts.month)]} ${parts.year}`;
}

function joinAddress(line1: string, line2: string) {
  return [line1, line2].map((line) => line.trim()).filter(Boolean).join(", ");
}

function money(raw: string) {
  const cleaned = raw.replace(/hk\$/gi, "").replace(/[$￥,\s]/g, "").replace(/元$/, "");
  if (!/^\d+(\.\d+)?$/.test(cleaned)) return null;
  const amount = Number(cleaned);
  return Number.isFinite(amount) ? amount : null;
}

function partyId(
  hkid: string,
  br: string,
  hkidStruck: boolean,
  brStruck: boolean,
  signatoryId: string,
) {
  if (signatoryId) return signatoryId;
  if (hkid && br) {
    if (hkidStruck && !brStruck) return br;
    if (brStruck && !hkidStruck) return hkid;
    return hkid;
  }
  if (hkid && !hkidStruck) return hkid;
  if (br && !brStruck) return br;
  return hkid || br;
}

function set(out: Record<string, string>, id: string, value: string) {
  const trimmed = value.trim();
  if (trimmed) out[id] = trimmed;
}

export function convertProvisional(
  values: Record<string, string>,
  strikes: Record<string, boolean>,
): { values: Record<string, string>; strikes: Record<string, boolean> } {
  const out: Record<string, string> = {};
  const crossed: Record<string, boolean> = {};
  set(out, T.refNo, text(values, P.refNo));

  const agreement = parseDate(text(values, P.formalSigningDate) || text(values, P.agreementDate));
  if (agreement) {
    set(out, T.agreementYear, agreement.year);
    set(out, T.agreementMonth, agreement.month);
    set(out, T.agreementDay, agreement.day);
    set(out, T.agreementDateEn, englishDate(agreement));
  } else {
    set(out, T.agreementDateEn, text(values, P.formalSigningDate) || text(values, P.agreementDate));
  }

  const start = parseDate(text(values, P.tenancyStart));
  const end = parseDate(text(values, P.tenancyEnd));
  if (start) {
    set(out, T.termFromYear, start.year);
    set(out, T.termFromMonth, start.month);
    set(out, T.termFromDay, start.day);
    set(out, T.rentDueDay, start.day);
  }
  if (end) {
    set(out, T.termToYear, end.year);
    set(out, T.termToMonth, end.month);
    set(out, T.termToDay, end.day);
  }

  set(out, T.premisesAddress, text(values, P.premisesAddress));
  set(out, T.landlordName, text(values, P.landlordName) || text(values, P.signatoryLandlordName));
  set(out, T.tenantName, text(values, P.tenantName) || text(values, P.signatoryTenantName));
  set(out, T.landlordAddress, joinAddress(text(values, P.landlordAddress1), text(values, P.landlordAddress2)));
  set(out, T.tenantAddress, joinAddress(text(values, P.tenantAddress1), text(values, P.tenantAddress2)));
  set(
    out,
    T.landlordSignId,
    partyId(
      text(values, P.landlordHkid),
      text(values, P.landlordBr),
      struck(strikes, PS.landlordIdHkid),
      struck(strikes, PS.landlordIdBr),
      text(values, P.signatoryLandlordId),
    ),
  );
  set(
    out,
    T.tenantSignId,
    partyId(
      text(values, P.tenantHkid),
      text(values, P.tenantBr),
      struck(strikes, PS.tenantIdHkid),
      struck(strikes, PS.tenantIdBr),
      text(values, P.signatoryTenantId),
    ),
  );

  set(out, T.monthlyRent, text(values, P.monthlyRent));
  set(out, T.rentFreeDays, text(values, P.rentFreeDays));
  set(out, T.rentFreeFrom, text(values, P.rentFreeStart));
  set(out, T.rentFreeTo, text(values, P.rentFreeEnd));

  const initial = money(text(values, P.initialDeposit));
  const balance = money(text(values, P.depositBalance));
  const initialBlank = !text(values, P.initialDeposit);
  const balanceBlank = !text(values, P.depositBalance);
  let deposit: number | null = null;
  if (initial != null && balance != null) deposit = initial + balance;
  else if (initial != null && balanceBlank) deposit = initial;
  else if (balance != null && initialBlank) deposit = balance;
  if (deposit != null && deposit > 0) {
    set(out, T.depositReceived, String(deposit));
    if (Number.isInteger(deposit) && deposit % 10 === 0 && deposit < 1_000_000_000) {
      const wan = Math.floor(deposit / 10000);
      const qian = Math.floor((deposit % 10000) / 1000);
      const bai = Math.floor((deposit % 1000) / 100);
      const shi = Math.floor((deposit % 100) / 10);
      if (wan) set(out, T.depositWan, String(wan));
      if (qian) set(out, T.depositQian, String(qian));
      if (bai) set(out, T.depositBai, String(bai));
      if (shi) set(out, T.depositShi, String(shi));
    }
  }

  const useText = text(values, P.permittedUse);
  const matchedUses = USES.filter((item) => item.pattern.test(useText));
  if (useText && matchedUses.length === 1) crossed[matchedUses[0].id] = true;

  // Inclusive rent means the landlord bears rates, management fee, and government rent.
  const rates = kept(strikes, [PS.rentRatesInclusive, PS.rentRatesExclusive]);
  if (rates === PS.rentRatesInclusive) {
    crossed[TS.feeMgmtTenant] = true;
    crossed[TS.feeRatesTenant] = true;
    crossed[TS.feeGovRentTenant] = true;
  } else if (rates === PS.rentRatesExclusive) {
    crossed[TS.feeMgmtLandlord] = true;
    crossed[TS.feeRatesLandlord] = true;
    crossed[TS.feeGovRentLandlord] = true;
  }

  set(out, T.breakNoticeMonths, text(values, P.breakNoticeMonths));
  set(out, T.breakLieuMonths, text(values, P.breakLieuMonths));
  set(out, T.breakLockMonths, text(values, P.breakFixedMonths));
  for (const id of [PS.breakWhoLandlord, PS.breakWhoTenant, PS.breakWhoEither]) {
    if (struck(strikes, id)) crossed[id] = true;
  }
  const who = kept(strikes, [PS.breakWhoLandlord, PS.breakWhoTenant, PS.breakWhoEither]);
  if (who === PS.breakWhoLandlord) {
    crossed[TS.breakPayLandlord] = true;
    crossed[TS.breakPayOther] = true;
  } else if (who === PS.breakWhoTenant) {
    crossed[TS.breakPayTenant] = true;
    crossed[TS.breakPayOther] = true;
  } else if (who === PS.breakWhoEither) {
    crossed[TS.breakPayLandlord] = true;
    crossed[TS.breakPayTenant] = true;
  }

  const remarks = [text(values, P.remarks1), text(values, P.remarks2), text(values, P.remarks3)];
  const minimum = text(values, P.minimumTenancyMonths);
  const inclusiveNotice = text(values, P.inclusiveNoticeMonths);
  if (minimum || inclusiveNotice) {
    const bits = [];
    if (minimum) bits.push(`最短租期 ${minimum} 個月`);
    if (inclusiveNotice) bits.push(`包括 ${inclusiveNotice} 個月通知`);
    remarks.push(bits.join("，"));
  }
  const rentFreePayer = kept(strikes, [PS.rentFreeLandlord, PS.rentFreeTenant]);
  if (rentFreePayer === PS.rentFreeLandlord) remarks.push("免租期內差餉、管理費及地租由業主支付");
  if (useText && matchedUses.length !== 1) remarks.push(useText);
  const remarkLines = remarks.filter(Boolean);
  const shown = remarkLines.slice(0, 4);
  const rest = remarkLines.slice(4);
  if (rest.length) shown.push(rest.join(" / "));
  set(out, T.remarks, shown.join("\n"));

  return { values: out, strikes: crossed };
}
