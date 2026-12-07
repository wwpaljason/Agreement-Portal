"use client";

import type { ReactNode, RefObject } from "react";
import { useDocMode, useEditor } from "../editor-context";
import { Fill } from "../tenancy/fields";

type Width = "grow" | "xs" | "sm" | "md" | "lg" | "xl";

export function MoneyDoc({
  rootRef,
  children,
}: {
  rootRef: RefObject<HTMLDivElement | null>;
  children: ReactNode;
}) {
  return (
    <div className="tenancy money" ref={rootRef}>
      <section className="page">
        <div className="page-content">
          <div className="page-fit">{children}</div>
        </div>
        <footer className="page-footer">
          <span>Page 1 第一頁</span>
        </footer>
      </section>
    </div>
  );
}

export function Head({ zh, en, children }: { zh: string; en: string; children?: ReactNode }) {
  return (
    <header className="head">
      <h1>{zh}</h1>
      <div className="en">{en}</div>
      {children}
    </header>
  );
}

export function Lab({ zh, en }: { zh: string; en: string }) {
  return (
    <span className="lab">
      <b>{zh}</b>
      <span>{en}</span>
    </span>
  );
}

export function Line({ zh, en, id, width = "grow" }: { zh: string; en: string; id: string; width?: Width }) {
  return (
    <div className="line">
      <Lab zh={zh} en={en} />
      <Fill id={id} width={width} />
    </div>
  );
}

export function Block({ zh, en, children }: { zh: string; en: string; children: ReactNode }) {
  return (
    <section className="block">
      <div className="block-title">
        <b>{zh}</b>
        <span>{en}</span>
      </div>
      {children}
    </section>
  );
}

export function Amount({ id }: { id: string }) {
  return (
    <div className="cell-fill num-fill">
      <span className="hkd">HK$</span>
      <Fill id={id} width="grow" />
    </div>
  );
}

export function Notes({ id }: { id: string }) {
  const editor = useEditor();
  const mode = useDocMode();
  const editable = mode === "edit" && editor.canEditField(id);
  const role = editor.fieldRoles[id] ?? "agent";
  return (
    <textarea
      className={["notes", editable ? `is-editable role-${role}` : "is-locked"].join(" ")}
      aria-label="Remarks"
      rows={3}
      value={editor.values[id] ?? ""}
      readOnly={!editable}
      maxLength={2000}
      spellCheck={false}
      onChange={(event) => editor.setValue(id, event.target.value)}
    />
  );
}

export function Tick({ id, children }: { id: string; children: ReactNode }) {
  const editor = useEditor();
  const mode = useDocMode();
  const on = !!editor.strikes[id];
  const interactive = mode === "edit" && editor.canEditStrikes;

  return (
    <span
      className={on ? "tick on" : "tick"}
      role={interactive ? "button" : undefined}
      tabIndex={interactive ? 0 : undefined}
      title={interactive ? "點擊勾選 Click to tick" : undefined}
      onClick={interactive ? () => editor.toggleStrike(id) : undefined}
      onKeyDown={
        interactive
          ? (event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                editor.toggleStrike(id);
              }
            }
          : undefined
      }
    >
      <span className="box">{on ? "✓" : ""}</span>
      <span className="tick-lab">{children}</span>
    </span>
  );
}
