"use client";

import { deleteCaseAction } from "@/app/actions";

export function DeleteCaseButton({ caseId, documentCount }: { caseId: string; documentCount: number }) {
  return (
    <form
      action={deleteCaseAction}
      onSubmit={(event) => {
        const extra = documentCount
          ? ` This also deletes ${documentCount} document${documentCount === 1 ? "" : "s"} and their party links.`
          : "";
        if (!confirm(`Delete this case?${extra}`)) event.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={caseId} />
      <button className="btn danger" type="submit">
        Delete case
      </button>
    </form>
  );
}
