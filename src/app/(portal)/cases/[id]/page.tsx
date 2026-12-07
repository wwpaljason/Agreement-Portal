import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { createAgreementAction, renameCaseAction } from "@/app/actions";
import { DeleteCaseButton } from "@/components/DeleteCaseButton";
import { getCase } from "@/lib/store";
import { caseTemplates, getTemplate } from "@/lib/templates/registry";

export const dynamic = "force-dynamic";

function stamp(iso: string) {
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Hong_Kong",
  }).format(new Date(iso));
}

export default async function CasePage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.email) redirect("/login");
  const { id } = await params;
  const item = await getCase(id);
  if (!item) notFound();

  return (
    <main className="wrap">
      <a className="back" href="/">
        Cases
      </a>
      <form className="create-row" action={renameCaseAction} style={{ margin: "12px 0 8px" }}>
        <input type="hidden" name="id" value={item.id} />
        <input
          className="title-input"
          name="title"
          defaultValue={item.title}
          maxLength={200}
          required
          aria-label="Case name"
        />
        <button className="btn" type="submit">
          Rename
        </button>
      </form>
      <p className="lede">
        Opened by {item.createdBy}. Add the documents that belong to this case.
      </p>
      <div className="create-row" style={{ marginBottom: 22 }}>
        {caseTemplates.map((template) => (
          <form key={template.slug} action={createAgreementAction}>
            <input type="hidden" name="templateSlug" value={template.slug} />
            <input type="hidden" name="caseId" value={item.id} />
            <button className="btn primary" type="submit">
              New {template.nameEn}
            </button>
          </form>
        ))}
      </div>
      {item.agreements.length === 0 ? (
        <div className="card">
          <h2>No documents yet</h2>
          <p>Add an agreement above. Landlord and tenant links live on each document.</p>
        </div>
      ) : (
        <div className="agreement-list">
          {item.agreements.map((row) => {
            const template = getTemplate(row.templateSlug);
            const premises = row.values.premisesAddress;
            return (
              <a key={row.id} className="card" href={`/agreements/${row.id}`}>
                <h2>{row.title}</h2>
                <p>
                  {template ? `${template.nameZh} · ${template.nameEn}` : row.templateSlug}
                  {premises ? ` · ${premises}` : ""}
                </p>
                <div className="meta">
                  Updated {stamp(row.updatedAt)} · {row.createdBy}
                </div>
              </a>
            );
          })}
        </div>
      )}
      <div style={{ marginTop: 28 }}>
        <DeleteCaseButton caseId={item.id} documentCount={item.agreements.length} />
      </div>
    </main>
  );
}
