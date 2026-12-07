import type { Role, TemplateDef } from "./types";

const agent = "agent" as const satisfies Role;
const landlord = "landlord" as const satisfies Role;
const tenant = "tenant" as const satisfies Role;

export const F = {
  invoiceNo: "invoiceNo",
  invoiceDate: "invoiceDate",
  refNo: "refNo",
  tenantName: "tenantName",
  tenantAddress: "tenantAddress",
  tenantTel: "tenantTel",
  landlordName: "landlordName",
  landlordAddress: "landlordAddress",
  landlordTel: "landlordTel",
  premisesAddress: "premisesAddress",
  termFrom: "termFrom",
  termTo: "termTo",
  monthlyRent: "monthlyRent",
  itemDeposit: "itemDeposit",
  itemRent: "itemRent",
  itemStamp: "itemStamp",
  itemCommission: "itemCommission",
  itemOther1Desc: "itemOther1Desc",
  itemOther1Amt: "itemOther1Amt",
  itemOther2Desc: "itemOther2Desc",
  itemOther2Amt: "itemOther2Amt",
  total: "total",
  bankName: "bankName",
  accountName: "accountName",
  accountNo: "accountNo",
  payee: "payee",
  dueDate: "dueDate",
  remarks: "remarks",
  issuedBy: "issuedBy",
} as const;

function field(id: string, labelZh: string, labelEn: string, defaultRole: Role) {
  return { id, labelZh, labelEn, defaultRole };
}

export const invoice: TemplateDef = {
  slug: "invoice",
  nameZh: "發票",
  nameEn: "Invoice",
  description: "One-page A4 invoice for the sums due under a tenancy. Bank account lines stay blank until you fill them in.",
  pages: 1,
  sections: [
    {
      id: "header",
      zh: "發票編號及日期",
      en: "Invoice number and date",
      fields: [
        field(F.refNo, "租約編號", "Tenancy ref.", agent),
        field(F.invoiceNo, "發票編號", "Invoice no.", agent),
        field(F.invoiceDate, "發票日期", "Invoice date", agent),
      ],
    },
    {
      id: "bill-to",
      zh: "致",
      en: "Bill to",
      fields: [
        field(F.tenantName, "租客姓名", "Tenant", tenant),
        field(F.tenantAddress, "租客地址", "Tenant address", tenant),
        field(F.tenantTel, "租客電話", "Tenant telephone", tenant),
      ],
    },
    {
      id: "from",
      zh: "由",
      en: "From",
      fields: [
        field(F.landlordName, "業主姓名", "Landlord", landlord),
        field(F.landlordAddress, "業主地址", "Landlord address", landlord),
        field(F.landlordTel, "業主電話", "Landlord telephone", landlord),
      ],
    },
    {
      id: "premises",
      zh: "物業及租期",
      en: "Premises and term",
      fields: [
        field(F.premisesAddress, "物業地址", "Premises", agent),
        field(F.termFrom, "租期開始", "Term from", agent),
        field(F.termTo, "租期結束", "Term to", agent),
        field(F.monthlyRent, "每月租金（港幣）", "Monthly rent HK$", agent),
      ],
    },
    {
      id: "sums",
      zh: "收費",
      en: "Sums",
      fields: [
        field(F.itemDeposit, "保證金（港幣）", "Security deposit HK$", agent),
        field(F.itemRent, "上期租金（港幣）", "Rent in advance HK$", agent),
        field(F.itemStamp, "印花稅租客部分（港幣）", "Stamp duty, tenant's share HK$", agent),
        field(F.itemCommission, "代理佣金（港幣）", "Agency commission HK$", agent),
        field(F.itemOther1Desc, "其他一說明", "Other 1 description", agent),
        field(F.itemOther1Amt, "其他一金額（港幣）", "Other 1 amount HK$", agent),
        field(F.itemOther2Desc, "其他二說明", "Other 2 description", agent),
        field(F.itemOther2Amt, "其他二金額（港幣）", "Other 2 amount HK$", agent),
        field(F.total, "合計（港幣）", "Total HK$", agent),
      ],
    },
    {
      id: "payment",
      zh: "付款資料",
      en: "Payment details",
      fields: [
        field(F.bankName, "銀行名稱", "Bank", landlord),
        field(F.accountName, "戶口名稱", "Account name", landlord),
        field(F.accountNo, "戶口號碼", "Account no.", landlord),
        field(F.payee, "收款人", "Payee", landlord),
        field(F.dueDate, "付款日期", "Due date", agent),
      ],
    },
    {
      id: "notes",
      zh: "備註",
      en: "Remarks",
      fields: [field(F.remarks, "備註", "Remarks", agent)],
    },
    {
      id: "issue",
      zh: "開單",
      en: "Issued by",
      fields: [field(F.issuedBy, "開單人", "Issued by", agent)],
    },
  ],
};
