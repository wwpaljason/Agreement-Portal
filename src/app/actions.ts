"use server";

import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { PortalError } from "@/lib/mongodb";
import {
  assignAgreementToCase,
  convertProvisionalToTenancy,
  createAgreement,
  createInvoiceAndReceiptFromTenancy,
  createCase,
  deleteAgreement,
  deleteCase,
  renameCase,
  saveFieldRoles,
} from "@/lib/store";

async function emailOrLogin() {
  const session = await auth();
  const email = session?.user?.email;
  if (!email) redirect("/login");
  return email;
}

function rethrowRedirect(error: unknown): never {
  if (
    typeof error === "object" &&
    error !== null &&
    "digest" in error &&
    String((error as { digest: unknown }).digest).startsWith("NEXT_REDIRECT")
  ) {
    throw error;
  }
  if (error instanceof PortalError) throw error;
  console.error(error);
  throw new PortalError("Could not reach MongoDB. Check MONGODB_URI in .env.local.");
}

export async function createCaseAction(formData: FormData) {
  const email = await emailOrLogin();
  const title = String(formData.get("title") ?? "");
  try {
    const id = await createCase(title, email);
    redirect(`/cases/${id}`);
  } catch (error) {
    rethrowRedirect(error);
  }
}

export async function renameCaseAction(formData: FormData) {
  await emailOrLogin();
  const id = String(formData.get("id") ?? "");
  const title = String(formData.get("title") ?? "");
  try {
    const ok = await renameCase(id, title);
    if (!ok) throw new PortalError("Case not found.");
  } catch (error) {
    rethrowRedirect(error);
  }
  redirect(`/cases/${id}`);
}

export async function deleteCaseAction(formData: FormData) {
  await emailOrLogin();
  const id = String(formData.get("id") ?? "");
  try {
    const ok = await deleteCase(id);
    if (!ok) throw new PortalError("Case not found.");
  } catch (error) {
    rethrowRedirect(error);
  }
  redirect("/");
}

export async function createAgreementAction(formData: FormData) {
  const email = await emailOrLogin();
  const slug = String(formData.get("templateSlug") ?? "");
  const caseId = String(formData.get("caseId") ?? "");
  try {
    const id = await createAgreement(slug, email, caseId);
    redirect(`/agreements/${id}`);
  } catch (error) {
    rethrowRedirect(error);
  }
}

export async function convertProvisionalAction(id: string) {
  const email = await emailOrLogin();
  try {
    const nextId = await convertProvisionalToTenancy(id, email);
    redirect(`/agreements/${nextId}`);
  } catch (error) {
    rethrowRedirect(error);
  }
}

export async function createInvoiceAndReceiptAction(id: string) {
  const email = await emailOrLogin();
  let href = "/";
  try {
    const created = await createInvoiceAndReceiptFromTenancy(id, email);
    href = created.caseId ? `/cases/${created.caseId}` : `/agreements/${created.invoiceId}`;
  } catch (error) {
    rethrowRedirect(error);
  }
  redirect(href);
}

export async function fileAgreementAction(formData: FormData) {
  await emailOrLogin();
  const agreementId = String(formData.get("agreementId") ?? "");
  const caseId = String(formData.get("caseId") ?? "");
  try {
    const ok = await assignAgreementToCase(agreementId, caseId);
    if (!ok) throw new PortalError("Agreement not found.");
  } catch (error) {
    rethrowRedirect(error);
  }
  redirect(`/cases/${caseId}`);
}

export async function saveRolesAction(slug: string, roles: Record<string, string>) {
  const email = await emailOrLogin();
  try {
    await saveFieldRoles(slug, roles, email);
  } catch (error) {
    rethrowRedirect(error);
  }
}

export async function deleteAgreementAction(id: string) {
  await emailOrLogin();
  let caseId = "";
  try {
    const filedUnder = await deleteAgreement(id);
    if (filedUnder == null) throw new PortalError("Agreement not found.");
    caseId = filedUnder;
  } catch (error) {
    rethrowRedirect(error);
  }
  redirect(caseId ? `/cases/${caseId}` : "/");
}
