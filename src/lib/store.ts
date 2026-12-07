import { ObjectId, type Collection } from "mongodb";
import { randomBytes } from "crypto";
import { getDb, PortalError } from "./mongodb";
import { convertProvisional } from "./convert-provisional";
import { tenancyToInvoice, tenancyToReceipt } from "./convert-tenancy";
import {
  getTemplate,
  resolveRoles,
  templateFields,
  templateStrikeIds,
} from "./templates/registry";
import type { Role } from "./templates/types";

export type CaseDoc = {
  _id: ObjectId;
  title: string;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
};

export type AgreementDoc = {
  _id: ObjectId;
  caseId?: ObjectId;
  templateSlug: string;
  title: string;
  values: Record<string, string>;
  strikes: Record<string, boolean>;
  createdBy: string;
  landlordToken: string;
  tenantToken: string;
  createdAt: Date;
  updatedAt: Date;
};

export type TemplateConfigDoc = {
  slug: string;
  fieldRoles: Record<string, Role>;
  updatedBy: string;
  updatedAt: Date;
};

export type AgentAgreement = {
  id: string;
  caseId: string | null;
  caseTitle: string | null;
  templateSlug: string;
  title: string;
  values: Record<string, string>;
  strikes: Record<string, boolean>;
  fieldRoles: Record<string, Role>;
  createdBy: string;
  landlordToken: string;
  tenantToken: string;
  createdAt: string;
  updatedAt: string;
};

export type CaseSummary = {
  id: string;
  title: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  documentCount: number;
};

export type CaseDetail = {
  id: string;
  title: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  agreements: AgentAgreement[];
};

export type PartyAgreement = {
  templateSlug: string;
  title: string;
  values: Record<string, string>;
  strikes: Record<string, boolean>;
  fieldRoles: Record<string, Role>;
  role: "landlord" | "tenant";
  updatedAt: string;
};

const MAX_VALUE = 2000;

function token() {
  return randomBytes(32).toString("base64url");
}

async function agreements(): Promise<Collection<AgreementDoc>> {
  const db = await getDb();
  return db.collection<AgreementDoc>("agreements");
}

async function cases(): Promise<Collection<CaseDoc>> {
  const db = await getDb();
  return db.collection<CaseDoc>("cases");
}

function cleanCaseTitle(input: unknown): string {
  if (typeof input !== "string") throw new PortalError("Case needs a name.");
  const title = input.trim().slice(0, 200);
  if (!title) throw new PortalError("Case needs a name.");
  return title;
}

async function touchCase(caseId: ObjectId) {
  await (await cases()).updateOne({ _id: caseId }, { $set: { updatedAt: new Date() } });
}

async function configs(): Promise<Collection<TemplateConfigDoc>> {
  const db = await getDb();
  return db.collection<TemplateConfigDoc>("templateConfigs");
}

export async function getFieldRoles(slug: string): Promise<Record<string, Role>> {
  const template = getTemplate(slug);
  if (!template) throw new PortalError("Unknown template.");
  const doc = await (await configs()).findOne({ slug });
  return resolveRoles(template, doc?.fieldRoles);
}

export async function saveFieldRoles(slug: string, incoming: unknown, email: string) {
  const template = getTemplate(slug);
  if (!template) throw new PortalError("Unknown template.");
  if (!incoming || typeof incoming !== "object") throw new PortalError("Bad roles.");
  const fieldRoles = resolveRoles(template, incoming as Record<string, unknown>);
  await (await configs()).updateOne(
    { slug },
    { $set: { slug, fieldRoles, updatedBy: email, updatedAt: new Date() } },
    { upsert: true },
  );
  return fieldRoles;
}

function cleanValues(templateSlug: string, input: unknown, allowed: Set<string>) {
  const template = getTemplate(templateSlug);
  if (!template) throw new PortalError("Unknown template.");
  if (input == null) return {};
  if (typeof input !== "object") throw new PortalError("Bad values.");
  const known = new Set(templateFields(template).map((field) => field.id));
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(input as Record<string, unknown>)) {
    if (!known.has(key) || !allowed.has(key)) continue;
    if (typeof value !== "string") throw new PortalError("Bad values.");
    out[key] = value.slice(0, MAX_VALUE);
  }
  return out;
}

function cleanStrikes(templateSlug: string, input: unknown) {
  const template = getTemplate(templateSlug);
  if (!template) throw new PortalError("Unknown template.");
  if (input == null) return {};
  if (typeof input !== "object") throw new PortalError("Bad strikes.");
  const known = new Set(templateStrikeIds(template));
  const out: Record<string, boolean> = {};
  for (const [key, value] of Object.entries(input as Record<string, unknown>)) {
    if (!known.has(key)) continue;
    if (typeof value !== "boolean") throw new PortalError("Bad strikes.");
    out[key] = value;
  }
  return out;
}

// Option ids contain dots. Mongo treats dots in $set paths as nesting, so
// `strikes.strike.breakWho.landlord` was stored as a tree and never read back.
function strikeStorageKey(id: string) {
  return id.replaceAll(".", "|");
}

export function readStrikes(templateSlug: string, raw: unknown): Record<string, boolean> {
  const template = getTemplate(templateSlug);
  const known = new Set(template ? templateStrikeIds(template) : []);
  const out: Record<string, boolean> = {};

  const visit = (node: unknown, prefix: string) => {
    if (!node || typeof node !== "object" || Array.isArray(node)) return;
    for (const [rawKey, value] of Object.entries(node as Record<string, unknown>)) {
      const key = rawKey.replaceAll("|", ".");
      const path = prefix ? `${prefix}.${key}` : key;
      if (typeof value === "boolean") {
        if (known.has(path)) out[path] = value;
      } else {
        visit(value, path);
      }
    }
  };

  visit(raw, "");
  return out;
}

function cleanTitle(input: unknown): string | undefined {
  if (input == null) return undefined;
  if (typeof input !== "string") throw new PortalError("Bad title.");
  const title = input.trim().slice(0, 200);
  return title || "Untitled agreement";
}

export async function createCase(title: string, email: string) {
  const now = new Date();
  const doc: CaseDoc = {
    _id: new ObjectId(),
    title: cleanCaseTitle(title),
    createdBy: email,
    createdAt: now,
    updatedAt: now,
  };
  await (await cases()).insertOne(doc);
  return doc._id.toHexString();
}

export async function renameCase(id: string, title: string) {
  if (!ObjectId.isValid(id)) return false;
  const result = await (await cases()).updateOne(
    { _id: new ObjectId(id) },
    { $set: { title: cleanCaseTitle(title), updatedAt: new Date() } },
  );
  return result.matchedCount > 0;
}

export async function deleteCase(id: string) {
  if (!ObjectId.isValid(id)) return false;
  const caseId = new ObjectId(id);
  const col = await cases();
  const existing = await col.findOne({ _id: caseId });
  if (!existing) return false;
  await (await agreements()).deleteMany({ caseId });
  const result = await col.deleteOne({ _id: caseId });
  return result.deletedCount > 0;
}

export async function createAgreement(slug: string, email: string, caseId: string) {
  const template = getTemplate(slug);
  if (!template) throw new PortalError("Unknown template.");
  if (!ObjectId.isValid(caseId)) throw new PortalError("Case not found.");
  const caseObjectId = new ObjectId(caseId);
  const parent = await (await cases()).findOne({ _id: caseObjectId });
  if (!parent) throw new PortalError("Case not found.");
  const now = new Date();
  const doc: AgreementDoc = {
    _id: new ObjectId(),
    caseId: caseObjectId,
    templateSlug: slug,
    title: `${template.nameEn}`,
    values: {},
    strikes: {},
    createdBy: email,
    landlordToken: token(),
    tenantToken: token(),
    createdAt: now,
    updatedAt: now,
  };
  await (await agreements()).insertOne(doc);
  await touchCase(caseObjectId);
  return doc._id.toHexString();
}

export async function convertProvisionalToTenancy(id: string, email: string) {
  if (!ObjectId.isValid(id)) throw new PortalError("Agreement not found.");
  const existing = await (await agreements()).findOne({ _id: new ObjectId(id) });
  if (!existing) throw new PortalError("Agreement not found.");
  if (existing.templateSlug !== "provisional-tenancy") {
    throw new PortalError("Only a provisional tenancy can be converted.");
  }
  const template = getTemplate("tenancy-agreement");
  if (!template) throw new PortalError("Unknown template.");

  const converted = convertProvisional(existing.values ?? {}, readStrikes(existing.templateSlug, existing.strikes));
  const allowed = new Set(templateFields(template).map((field) => field.id));
  const values = cleanValues(template.slug, converted.values, allowed);
  const strikes = cleanStrikes(template.slug, converted.strikes);
  const stored: Record<string, boolean> = {};
  for (const [key, value] of Object.entries(strikes)) stored[strikeStorageKey(key)] = value;

  const now = new Date();
  const title =
    existing.title.trim() && existing.title.trim() !== "Provisional Tenancy Agreement"
      ? existing.title.trim().slice(0, 200)
      : template.nameEn;
  const doc: AgreementDoc = {
    _id: new ObjectId(),
    ...(existing.caseId ? { caseId: existing.caseId } : {}),
    templateSlug: template.slug,
    title,
    values,
    strikes: stored,
    createdBy: email,
    landlordToken: token(),
    tenantToken: token(),
    createdAt: now,
    updatedAt: now,
  };
  await (await agreements()).insertOne(doc);
  if (existing.caseId) await touchCase(existing.caseId);
  return doc._id.toHexString();
}

function derivedTitle(sourceTitle: string, templateName: string) {
  const title = sourceTitle.trim();
  if (!title || title === "Tenancy Agreement") return templateName;
  return `${title} — ${templateName}`.slice(0, 200);
}

function buildAgreement(
  templateSlug: string,
  title: string,
  values: Record<string, string>,
  strikes: Record<string, boolean>,
  email: string,
  caseId: ObjectId | undefined,
  at: Date,
): AgreementDoc {
  const template = getTemplate(templateSlug);
  if (!template) throw new PortalError("Unknown template.");
  const allowed = new Set(templateFields(template).map((field) => field.id));
  const cleanedValues = cleanValues(template.slug, values, allowed);
  const cleanedStrikes = cleanStrikes(template.slug, strikes);
  const stored: Record<string, boolean> = {};
  for (const [key, value] of Object.entries(cleanedStrikes)) stored[strikeStorageKey(key)] = value;
  return {
    _id: new ObjectId(),
    ...(caseId ? { caseId } : {}),
    templateSlug: template.slug,
    title,
    values: cleanedValues,
    strikes: stored,
    createdBy: email,
    landlordToken: token(),
    tenantToken: token(),
    createdAt: at,
    updatedAt: at,
  };
}

export async function createInvoiceAndReceiptFromTenancy(id: string, email: string) {
  if (!ObjectId.isValid(id)) throw new PortalError("Agreement not found.");
  const existing = await (await agreements()).findOne({ _id: new ObjectId(id) });
  if (!existing) throw new PortalError("Agreement not found.");
  if (existing.templateSlug !== "tenancy-agreement") {
    throw new PortalError("Only a tenancy agreement can generate an invoice and receipt.");
  }
  const invoiceTemplate = getTemplate("invoice");
  const receiptTemplate = getTemplate("receipt");
  if (!invoiceTemplate || !receiptTemplate) throw new PortalError("Unknown template.");

  const source = existing.values ?? {};
  const invoice = tenancyToInvoice(source);
  const receipt = tenancyToReceipt(source);
  const now = new Date();
  const invoiceDoc = buildAgreement(
    invoiceTemplate.slug,
    derivedTitle(existing.title, invoiceTemplate.nameEn),
    invoice.values,
    invoice.strikes,
    email,
    existing.caseId,
    new Date(now.getTime() + 1),
  );
  const receiptDoc = buildAgreement(
    receiptTemplate.slug,
    derivedTitle(existing.title, receiptTemplate.nameEn),
    receipt.values,
    receipt.strikes,
    email,
    existing.caseId,
    now,
  );
  await (await agreements()).insertMany([receiptDoc, invoiceDoc]);
  if (existing.caseId) await touchCase(existing.caseId);
  return {
    invoiceId: invoiceDoc._id.toHexString(),
    receiptId: receiptDoc._id.toHexString(),
    caseId: existing.caseId ? existing.caseId.toHexString() : null,
  };
}

function toAgent(
  doc: AgreementDoc,
  fieldRoles: Record<string, Role>,
  caseTitle: string | null = null,
): AgentAgreement {
  return {
    id: doc._id.toHexString(),
    caseId: doc.caseId ? doc.caseId.toHexString() : null,
    caseTitle,
    templateSlug: doc.templateSlug,
    title: doc.title,
    values: doc.values ?? {},
    strikes: readStrikes(doc.templateSlug, doc.strikes),
    fieldRoles,
    createdBy: doc.createdBy,
    landlordToken: doc.landlordToken,
    tenantToken: doc.tenantToken,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

async function hydrate(docs: AgreementDoc[], caseTitles?: Map<string, string>): Promise<AgentAgreement[]> {
  const roleCache = new Map<string, Record<string, Role>>();
  const rows: AgentAgreement[] = [];
  for (const doc of docs) {
    let roles = roleCache.get(doc.templateSlug);
    if (!roles) {
      roles = await getFieldRoles(doc.templateSlug);
      roleCache.set(doc.templateSlug, roles);
    }
    const caseId = doc.caseId?.toHexString() ?? null;
    rows.push(toAgent(doc, roles, caseId && caseTitles ? (caseTitles.get(caseId) ?? null) : null));
  }
  return rows;
}

function toCaseSummary(doc: CaseDoc, documentCount: number): CaseSummary {
  return {
    id: doc._id.toHexString(),
    title: doc.title,
    createdBy: doc.createdBy,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
    documentCount,
  };
}

export async function listCases(): Promise<CaseSummary[]> {
  const docs = await (await cases()).find({}).sort({ updatedAt: -1 }).toArray();
  const counts = await (await agreements())
    .aggregate<{ _id: ObjectId; n: number }>([
      { $match: { caseId: { $type: "objectId" } } },
      { $group: { _id: "$caseId", n: { $sum: 1 } } },
    ])
    .toArray();
  const byId = new Map(counts.map((row) => [row._id.toHexString(), row.n]));
  return docs.map((doc) => toCaseSummary(doc, byId.get(doc._id.toHexString()) ?? 0));
}

export async function getCase(id: string): Promise<CaseDetail | null> {
  if (!ObjectId.isValid(id)) return null;
  const doc = await (await cases()).findOne({ _id: new ObjectId(id) });
  if (!doc) return null;
  const agreementsInCase = await (await agreements())
    .find({ caseId: doc._id })
    .sort({ updatedAt: -1 })
    .toArray();
  const titles = new Map([[doc._id.toHexString(), doc.title]]);
  return {
    id: doc._id.toHexString(),
    title: doc.title,
    createdBy: doc.createdBy,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
    agreements: await hydrate(agreementsInCase, titles),
  };
}

export async function listUnfiledAgreements(): Promise<AgentAgreement[]> {
  const docs = await (await agreements())
    .find({ caseId: { $exists: false } })
    .sort({ updatedAt: -1 })
    .toArray();
  return hydrate(docs);
}

export async function assignAgreementToCase(agreementId: string, caseId: string) {
  if (!ObjectId.isValid(agreementId) || !ObjectId.isValid(caseId)) return false;
  const caseObjectId = new ObjectId(caseId);
  const parent = await (await cases()).findOne({ _id: caseObjectId });
  if (!parent) throw new PortalError("Case not found.");
  const result = await (await agreements()).updateOne(
    { _id: new ObjectId(agreementId) },
    { $set: { caseId: caseObjectId, updatedAt: new Date() } },
  );
  if (!result.matchedCount) return false;
  await touchCase(caseObjectId);
  return true;
}

export async function getAgreement(id: string): Promise<AgentAgreement | null> {
  if (!ObjectId.isValid(id)) return null;
  const doc = await (await agreements()).findOne({ _id: new ObjectId(id) });
  if (!doc) return null;
  let caseTitle: string | null = null;
  if (doc.caseId) {
    const parent = await (await cases()).findOne({ _id: doc.caseId }, { projection: { title: 1 } });
    caseTitle = parent?.title ?? null;
  }
  return toAgent(doc, await getFieldRoles(doc.templateSlug), caseTitle);
}

export async function getAgreementByToken(partyToken: string): Promise<PartyAgreement | null> {
  if (!partyToken || partyToken.length < 20) return null;
  const col = await agreements();
  const doc = await col.findOne({
    $or: [{ landlordToken: partyToken }, { tenantToken: partyToken }],
  });
  if (!doc) return null;
  const role = doc.landlordToken === partyToken ? "landlord" : "tenant";
  return {
    templateSlug: doc.templateSlug,
    title: doc.title,
    values: doc.values ?? {},
    strikes: readStrikes(doc.templateSlug, doc.strikes),
    fieldRoles: await getFieldRoles(doc.templateSlug),
    role,
    updatedAt: doc.updatedAt.toISOString(),
  };
}

async function applyPatch(
  filter: Record<string, unknown>,
  templateSlug: string,
  values: Record<string, string>,
  strikes: Record<string, boolean>,
  title: string | undefined,
  currentStrikes: unknown,
) {
  const set: Record<string, unknown> = { updatedAt: new Date() };
  for (const [key, value] of Object.entries(values)) set[`values.${key}`] = value;
  if (title !== undefined) set.title = title;
  if (Object.keys(strikes).length) {
    const merged = { ...readStrikes(templateSlug, currentStrikes), ...strikes };
    const stored: Record<string, boolean> = {};
    for (const [key, value] of Object.entries(merged)) stored[strikeStorageKey(key)] = value;
    set.strikes = stored;
  }
  const result = await (await agreements()).updateOne(filter, { $set: set });
  return result.matchedCount > 0;
}

async function touchAgreementCase(doc: AgreementDoc) {
  if (doc.caseId) await touchCase(doc.caseId);
}

export async function updateAgreementAsAgent(id: string, body: unknown) {
  if (!ObjectId.isValid(id)) return false;
  if (!body || typeof body !== "object") throw new PortalError("Bad request.");
  const existing = await (await agreements()).findOne({ _id: new ObjectId(id) });
  if (!existing) return false;
  const roles = await getFieldRoles(existing.templateSlug);
  const allowed = new Set(Object.keys(roles));
  const payload = body as Record<string, unknown>;
  const values = cleanValues(existing.templateSlug, payload.values, allowed);
  const strikes = cleanStrikes(existing.templateSlug, payload.strikes);
  const title = cleanTitle(payload.title);
  const ok = await applyPatch(
    { _id: existing._id },
    existing.templateSlug,
    values,
    strikes,
    title,
    existing.strikes,
  );
  if (ok) await touchAgreementCase(existing);
  return ok;
}

export async function updateAgreementAsParty(partyToken: string, body: unknown) {
  const existing = await (await agreements()).findOne({
    $or: [{ landlordToken: partyToken }, { tenantToken: partyToken }],
  });
  if (!existing) return false;
  if (!body || typeof body !== "object") throw new PortalError("Bad request.");
  const role = existing.landlordToken === partyToken ? "landlord" : "tenant";
  const roles = await getFieldRoles(existing.templateSlug);
  const allowed = new Set(
    Object.entries(roles)
      .filter(([, fieldRole]) => fieldRole === role)
      .map(([fieldId]) => fieldId),
  );
  const payload = body as Record<string, unknown>;
  const values = cleanValues(existing.templateSlug, payload.values, allowed);
  const ok = await applyPatch(
    role === "landlord" ? { landlordToken: partyToken } : { tenantToken: partyToken },
    existing.templateSlug,
    values,
    {},
    undefined,
    existing.strikes,
  );
  if (ok) await touchAgreementCase(existing);
  return ok;
}

export async function deleteAgreement(id: string): Promise<string | null> {
  if (!ObjectId.isValid(id)) return null;
  const col = await agreements();
  const existing = await col.findOne({ _id: new ObjectId(id) });
  if (!existing) return null;
  await col.deleteOne({ _id: existing._id });
  if (existing.caseId) await touchCase(existing.caseId);
  return existing.caseId?.toHexString() ?? "";
}
