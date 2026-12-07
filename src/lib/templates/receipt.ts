import type { Role, TemplateDef } from "./types";

const agent = "agent" as const satisfies Role;
const landlord = "landlord" as const satisfies Role;
const tenant = "tenant" as const satisfies Role;

export const F = {
  receiptNo: "receiptNo",
  receiptDate: "receiptDate",
  refNo: "refNo",
  receivedFrom: "receivedFrom",
  receivedFromId: "receivedFromId",
  payerAddress: "payerAddress",
  payerTel: "payerTel",
  amountInWords: "amountInWords",
  depositAmount: "depositAmount",
  rentAmount: "rentAmount",
  stampAmount: "stampAmount",
  commissionAmount: "commissionAmount",
  other1Desc: "other1Desc",
  other1Amt: "other1Amt",
  other2Desc: "other2Desc",
  other2Amt: "other2Amt",
  total: "total",
  premisesAddress: "premisesAddress",
  periodFrom: "periodFrom",
  periodTo: "periodTo",
  chequeNo: "chequeNo",
  bankName: "bankName",
  remarks: "remarks",
  landlordName: "landlordName",
  receivedByName: "receivedByName",
  receivedById: "receivedById",
} as const;

export const S = {
  forDeposit: "check.for.deposit",
  forRent: "check.for.rent",
  forStamp: "check.for.stamp",
  forCommission: "check.for.commission",
  forOther1: "check.for.other1",
  forOther2: "check.for.other2",
  payCash: "check.pay.cash",
  payCheque: "check.pay.cheque",
  payTransfer: "check.pay.transfer",
} as const;

function field(id: string, labelZh: string, labelEn: string, defaultRole: Role) {
  return { id, labelZh, labelEn, defaultRole };
}

export const receipt: TemplateDef = {
  slug: "receipt",
  nameZh: "收據",
  nameEn: "Receipt",
  description: "One-page A4 receipt for sums received under a tenancy. Payment method and bank stay blank until you fill them in.",
  pages: 1,
  sections: [
    {
      id: "header",
      zh: "收據編號及日期",
      en: "Receipt number and date",
      fields: [
        field(F.refNo, "租約編號", "Tenancy ref.", agent),
        field(F.receiptNo, "收據編號", "Receipt no.", agent),
        field(F.receiptDate, "收據日期", "Receipt date", agent),
      ],
    },
    {
      id: "from",
      zh: "付款人",
      en: "Received from",
      fields: [
        field(F.receivedFrom, "付款人姓名", "Received from", tenant),
        field(F.receivedFromId, "付款人身份證 / 商業登記證號碼", "Payer HKID / BR", agent),
        field(F.payerAddress, "付款人地址", "Payer address", tenant),
        field(F.payerTel, "付款人電話", "Payer telephone", tenant),
      ],
    },
    {
      id: "premises",
      zh: "物業及期間",
      en: "Premises and period",
      fields: [
        field(F.premisesAddress, "物業地址", "Premises", agent),
        field(F.periodFrom, "期間開始", "Period from", agent),
        field(F.periodTo, "期間結束", "Period to", agent),
      ],
    },
    {
      id: "sums",
      zh: "款項",
      en: "Sums received",
      fields: [
        field(F.depositAmount, "保證金（港幣）", "Security deposit HK$", agent),
        field(F.rentAmount, "上期租金（港幣）", "Rent in advance HK$", agent),
        field(F.stampAmount, "印花稅租客部分（港幣）", "Stamp duty, tenant's share HK$", agent),
        field(F.commissionAmount, "代理佣金（港幣）", "Agency commission HK$", agent),
        field(F.other1Desc, "其他一說明", "Other 1 description", agent),
        field(F.other1Amt, "其他一金額（港幣）", "Other 1 amount HK$", agent),
        field(F.other2Desc, "其他二說明", "Other 2 description", agent),
        field(F.other2Amt, "其他二金額（港幣）", "Other 2 amount HK$", agent),
        field(F.total, "合計（港幣）", "Total HK$", agent),
        field(F.amountInWords, "金額大寫", "Amount in words", agent),
      ],
      strikes: [
        {
          id: "for",
          kind: "check",
          labelZh: "款項性質",
          labelEn: "What the money is for",
          options: [
            { id: S.forDeposit, zh: "保證金", en: "Security deposit" },
            { id: S.forRent, zh: "上期租金", en: "Rent in advance" },
            { id: S.forStamp, zh: "印花稅", en: "Stamp duty" },
            { id: S.forCommission, zh: "代理佣金", en: "Agency commission" },
            { id: S.forOther1, zh: "其他一", en: "Other 1" },
            { id: S.forOther2, zh: "其他二", en: "Other 2" },
          ],
        },
      ],
    },
    {
      id: "payment",
      zh: "付款方式",
      en: "Payment method",
      fields: [
        field(F.chequeNo, "支票號碼", "Cheque no.", agent),
        field(F.bankName, "銀行", "Bank", agent),
      ],
      strikes: [
        {
          id: "pay",
          kind: "check",
          labelZh: "付款方式",
          labelEn: "Paid by",
          options: [
            { id: S.payCash, zh: "現金", en: "Cash" },
            { id: S.payCheque, zh: "支票", en: "Cheque" },
            { id: S.payTransfer, zh: "轉帳", en: "Transfer" },
          ],
        },
      ],
    },
    {
      id: "notes",
      zh: "備註",
      en: "Remarks",
      fields: [field(F.remarks, "備註", "Remarks", agent)],
    },
    {
      id: "sign",
      zh: "簽收",
      en: "Received by",
      fields: [
        field(F.landlordName, "業主姓名", "Landlord", landlord),
        field(F.receivedByName, "收款人姓名", "Received by", landlord),
        field(F.receivedById, "收款人身份證 / 商業登記證號碼", "Receiver HKID / BR", agent),
      ],
    },
  ],
};
