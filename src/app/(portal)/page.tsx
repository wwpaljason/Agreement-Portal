import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { createCaseAction, fileAgreementAction } from "@/app/actions";
import { listCases, listUnfiledAgreements, type AgentAgreement, type CaseSummary } from "@/lib/store";
import { getTemplate } from "@/lib/templates/registry";

export const dynamic = "force-dynamic";

function stamp(iso: string) {
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Hong_Kong",
  }).format(new Date(iso));
}

function documentCount(n: number) {
  return `${n} document${n === 1 ? "" : "s"}`;
}

export default async function HomePage() {
  const session = await auth();
  if (!session?.user?.email) redirect("/login");

  let cases: CaseSummary[] = [];
  let unfiled: AgentAgreement[] = [];
  let dbError = "";
  try {
    [cases, unfiled] = await Promise.all([listCases(), listUnfiledAgreements()]);
  } catch (error) {
    dbError = error instanceof Error ? error.message : "Could not reach MongoDB.";
  }

  return (
    <main className="wrap">
      <h1>Cases</h1>
      <p className="lede">A case groups the documents for one deal. Create a case, then add agreements inside it.</p>
      {dbError && <p className="banner">{dbError}</p>}
      <form className="create-row" action={createCaseAction} style={{ marginBottom: 22 }}>
        <input
          className="name-input"
          name="title"
          placeholder="Case name"
          maxLength={200}
          required
          disabled={!!dbError}
          aria-label="Case name"
        />
        <button className="btn primary" type="submit" disabled={!!dbError}>
          New case
        </button>
      </form>
      {cases.length === 0 ? (
        <div className="card">
          <h2>No cases yet</h2>
          <p>Name a case, then add a provisional or tenancy agreement to it.</p>
        </div>
      ) : (
        <div className="agreement-list">
          {cases.map((row) => (
            <a key={row.id} className="card" href={`/cases/${row.id}`}>
              <h2>{row.title}</h2>
              <p>{documentCount(row.documentCount)}</p>
              <div className="meta">
                Updated {stamp(row.updatedAt)} · {row.createdBy}
              </div>
            </a>
          ))}
        </div>
      )}
      {unfiled.length > 0 && (
        <>
          <p className="section-label">Not in a case</p>
          <div className="agreement-list">
            {unfiled.map((row) => {
              const template = getTemplate(row.templateSlug);
              const premises = row.values.premisesAddress;
              return (
                <div key={row.id} className="card">
                  <a className="card-link" href={`/agreements/${row.id}`}>
                    <h2>{row.title}</h2>
                    <p>
                      {template ? `${template.nameZh} · ${template.nameEn}` : row.templateSlug}
                      {premises ? ` · ${premises}` : ""}
                    </p>
                    <div className="meta">
                      Updated {stamp(row.updatedAt)} · {row.createdBy}
                    </div>
                  </a>
                  {cases.length > 0 && (
                    <form className="card-row" action={fileAgreementAction} style={{ marginTop: 12 }}>
                      <input type="hidden" name="agreementId" value={row.id} />
                      <select className="case-select" name="caseId" required defaultValue="">
                        <option value="" disabled>
                          Move into…
                        </option>
                        {cases.map((item) => (
                          <option key={item.id} value={item.id}>
                            {item.title}
                          </option>
                        ))}
                      </select>
                      <button className="btn" type="submit">
                        Move
                      </button>
                    </form>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}
    </main>
  );
}
