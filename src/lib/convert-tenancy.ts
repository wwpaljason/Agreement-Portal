import { F as I } from "./templates/invoice";
import { F as R, S as RS } from "./templates/receipt";
import { F as T } from "./templates/tenancy-agreement";

function text(values: Record<string, string>, id: string) {
  return (values[id] ?? "").trim();
}

function money(raw: string) {
  const cleaned = raw.replace(/hk\$/gi, "").replace(/[$￥,\s]/g, "").replace(/元$/, "");
  if (!/^\d+(\.\d+)?$/.test(cleaned)) return null;
  const amount = Number(cleaned);
  return Number.isFinite(amount) ? amount : null;
}

function formatAmount(amount: number) {
  const rounded = Math.round(amount * 100) / 100;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2);
}

function zhDate(year: string, month: string, day: string) {
  if (!year && !month && !day) return "";
  return `${year}年${month}月${day}日`;
}

function set(out: Record<string, string>, id: string, value: string) {
  const trimmed = value.trim();
  if (trimmed) out[id] = trimmed;
}

function depositAmount(values: Record<string, string>) {
  const received = text(values, T.depositReceived);
  if (received) return received;
  const parts = [
    [T.depositWan, 10000],
    [T.depositQian, 1000],
    [T.depositBai, 100],
    [T.depositShi, 10],
  ] as const;
  let seen = false;
  let total = 0;
  for (const [id, unit] of parts) {
    const amount = money(text(values, id));
    if (amount == null) continue;
    seen = true;
    total += amount * unit;
  }
  return seen && total > 0 ? formatAmount(total) : "";
}

function agreementDate(values: Record<string, string>) {
  return (
    text(values, T.agreementDateEn) ||
    zhDate(text(values, T.agreementYear), text(values, T.agreementMonth), text(values, T.agreementDay))
  );
}

type TenancyFacts = {
  refNo: string;
  date: string;
  landlordName: string;
  landlordAddress: string;
  landlordTel: string;
  landlordId: string;
  tenantName: string;
  tenantAddress: string;
  tenantTel: string;
  tenantId: string;
  premisesAddress: string;
  termFrom: string;
  termTo: string;
  monthlyRent: string;
  deposit: string;
  accountNo: string;
  total: string;
};

function readTenancy(values: Record<string, string>): TenancyFacts {
  const deposit = depositAmount(values);
  const monthlyRent = text(values, T.monthlyRent);
  const rent = money(monthlyRent);
  const held = money(deposit);
  let total = "";
  if (rent != null || held != null) {
    const sum = (rent ?? 0) + (held ?? 0);
    if (sum > 0) total = formatAmount(sum);
  }
  return {
    refNo: text(values, T.refNo),
    date: agreementDate(values),
    landlordName: text(values, T.landlordName),
    landlordAddress: text(values, T.landlordAddress),
    landlordTel: text(values, T.landlordTel),
    landlordId: text(values, T.landlordSignId),
    tenantName: text(values, T.tenantName),
    tenantAddress: text(values, T.tenantAddress),
    tenantTel: text(values, T.tenantTel),
    tenantId: text(values, T.tenantSignId),
    premisesAddress: text(values, T.premisesAddress),
    termFrom: zhDate(text(values, T.termFromYear), text(values, T.termFromMonth), text(values, T.termFromDay)),
    termTo: zhDate(text(values, T.termToYear), text(values, T.termToMonth), text(values, T.termToDay)),
    monthlyRent,
    deposit,
    accountNo: text(values, T.rentAccount),
    total,
  };
}

export function tenancyToInvoice(values: Record<string, string>): {
  values: Record<string, string>;
  strikes: Record<string, boolean>;
} {
  const src = readTenancy(values);
  const out: Record<string, string> = {};
  set(out, I.refNo, src.refNo);
  set(out, I.invoiceDate, src.date);
  set(out, I.tenantName, src.tenantName);
  set(out, I.tenantAddress, src.tenantAddress);
  set(out, I.tenantTel, src.tenantTel);
  set(out, I.landlordName, src.landlordName);
  set(out, I.landlordAddress, src.landlordAddress);
  set(out, I.landlordTel, src.landlordTel);
  set(out, I.premisesAddress, src.premisesAddress);
  set(out, I.termFrom, src.termFrom);
  set(out, I.termTo, src.termTo);
  set(out, I.monthlyRent, src.monthlyRent);
  set(out, I.itemDeposit, src.deposit);
  set(out, I.itemRent, src.monthlyRent);
  set(out, I.total, src.total);
  set(out, I.accountNo, src.accountNo);
  set(out, I.payee, src.landlordName);
  return { values: out, strikes: {} };
}

export function tenancyToReceipt(values: Record<string, string>): {
  values: Record<string, string>;
  strikes: Record<string, boolean>;
} {
  const src = readTenancy(values);
  const out: Record<string, string> = {};
  const ticks: Record<string, boolean> = {};
  set(out, R.refNo, src.refNo);
  set(out, R.receiptDate, src.date);
  set(out, R.receivedFrom, src.tenantName);
  set(out, R.receivedFromId, src.tenantId);
  set(out, R.payerAddress, src.tenantAddress);
  set(out, R.payerTel, src.tenantTel);
  set(out, R.premisesAddress, src.premisesAddress);
  set(out, R.periodFrom, src.termFrom);
  set(out, R.periodTo, src.termTo);
  set(out, R.depositAmount, src.deposit);
  set(out, R.rentAmount, src.monthlyRent);
  set(out, R.total, src.total);
  set(out, R.landlordName, src.landlordName);
  set(out, R.receivedByName, src.landlordName);
  set(out, R.receivedById, src.landlordId);
  if (src.deposit) ticks[RS.forDeposit] = true;
  if (src.monthlyRent) ticks[RS.forRent] = true;
  return { values: out, strikes: ticks };
}
