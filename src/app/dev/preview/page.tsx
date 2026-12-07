import { notFound } from "next/navigation";
import { AgreementEditor } from "@/components/AgreementEditor";
import { defaultRoles, getTemplate } from "@/lib/templates/registry";
import { provisionalTenancy } from "@/lib/templates/provisional-tenancy";
import { S as RS } from "@/lib/templates/receipt";
import { S } from "@/lib/templates/tenancy-agreement";

export const dynamic = "force-dynamic";

const sample = {
  refNo: "TA-001",
  landlordName: "陳大文",
  tenantName: "李小美",
  premisesAddress: "九龍太子道西 123 號太子大廈 5 樓 A 室",
  monthlyRent: "18000",
};

export default async function PreviewPage({
  searchParams,
}: {
  searchParams: Promise<{ as?: string; template?: string }>;
}) {
  if (process.env.NODE_ENV === "production") notFound();
  const { as, template: templateSlug } = await searchParams;
  const actor = as === "landlord" || as === "tenant" ? as : "agent";
  const template = getTemplate(templateSlug ?? "") ?? provisionalTenancy;
  const tenancy = template.slug === "tenancy-agreement";
  const invoice = template.slug === "invoice";
  const receipt = template.slug === "receipt";

  const values: Record<string, string> = tenancy
    ? { ...sample, rentDueDay: "1" }
    : invoice
      ? {
          ...sample,
          invoiceDate: "1 January 2026",
          tenantAddress: "香港中環皇后大道中 1 號",
          landlordAddress: "九龍觀塘道 88 號",
          tenantTel: "9123 4567",
          landlordTel: "2345 6789",
          termFrom: "2026年1月1日",
          termTo: "2027年12月31日",
          itemDeposit: "36000",
          itemRent: "18000",
          total: "54000",
          payee: "陳大文",
        }
      : receipt
        ? {
            refNo: sample.refNo,
            receiptDate: "1 January 2026",
            receivedFrom: sample.tenantName,
            receivedFromId: "A123456(7)",
            payerAddress: "香港中環皇后大道中 1 號",
            payerTel: "9123 4567",
            premisesAddress: sample.premisesAddress,
            periodFrom: "2026年1月1日",
            periodTo: "2027年12月31日",
            depositAmount: "36000",
            rentAmount: "18000",
            total: "54000",
            landlordName: sample.landlordName,
            receivedByName: sample.landlordName,
          }
        : { landlordName: sample.landlordName, tenantName: sample.tenantName, premisesAddress: "九龍太子道西 123 號" };

  const strikes: Record<string, boolean> = tenancy
    ? { [S.useResidential]: true, [S.feeMgmtTenant]: true }
    : receipt
      ? { [RS.forDeposit]: true, [RS.forRent]: true }
      : {};

  return (
    <AgreementEditor
      actor={actor}
      templateSlug={template.slug}
      title="Preview"
      subtitle={`${template.nameZh} ${template.nameEn}`}
      values={values}
      strikes={strikes}
      fieldRoles={defaultRoles(template)}
      saveUrl={null}
      landlordToken="preview-landlord-token-not-saved"
      tenantToken="preview-tenant-token-not-saved"
    />
  );
}
