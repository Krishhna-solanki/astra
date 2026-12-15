"use client";

import { ArrowDown, ArrowUp, Eye, EyeOff, Pencil } from "lucide-react";
import { useId, useState } from "react";
import { Button } from "@/components/ui/Button";
import { backend } from "@/lib/admin/store";
import type { AdminCategory } from "@/types/admin";
import { useT } from "../i18n";
import { RequirePermission } from "../session";
import { Field, Input, Modal, Notice, PageHeader, StatusPill, run } from "../ui";

export function CategoriesScreen() {
  const uid = useId();
  const { t, lang } = useT();
  const C = t.categories;
  const [editing, setEditing] = useState<AdminCategory | null>(null);
  const [names, setNames] = useState({ hi: "", en: "" });

  return (
    <RequirePermission permission="categories.manage">
      {({ state }) => {
        const counts = (slug: string) => state.articles.filter((a) => a.category === slug && a.status === "published").length;
        return (
          <>
            <PageHeader title={C.title} description={C.intro} />
            <Notice className="mb-5">
              {C.notice}
            </Notice>

            <div className="overflow-x-auto rounded-lg border border-silver-200 bg-white shadow-xs">
              <table className="w-full min-w-[40rem] text-left text-sm">
                <thead className="border-b border-silver-200 bg-silver-50 text-silver-600">
                  <tr>
                    <th className="px-4 py-3 font-semibold">{C.order}</th>
                    <th className="px-4 py-3 font-semibold">{C.nameHi}</th>
                    <th className="px-4 py-3 font-semibold">{C.nameEn}</th>
                    <th className="px-4 py-3 font-semibold">{C.url}</th>
                    <th className="px-4 py-3 font-semibold">{C.published}</th>
                    <th className="px-4 py-3 font-semibold">{C.menu}</th>
                    <th className="px-4 py-3">
                      <span className="sr-only">{t.common.actions}</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-silver-100">
                  {state.categories.map((c, i) => (
                    <tr key={c.slug}>
                      <td className="px-4 py-2.5">
                        <div className="flex">
                          <Button size="sm" variant="ghost" aria-label={C.up(c[lang])} disabled={i === 0} onClick={() => run(() => backend.moveCategory(c.slug, -1))}>
                            <ArrowUp aria-hidden="true" />
                          </Button>
                          <Button size="sm" variant="ghost" aria-label={C.down(c[lang])} disabled={i === state.categories.length - 1} onClick={() => run(() => backend.moveCategory(c.slug, 1))}>
                            <ArrowDown aria-hidden="true" />
                          </Button>
                        </div>
                      </td>
                      <td className="px-4 py-2.5 font-semibold text-navy-950">{c.hi}</td>
                      <td className="px-4 py-2.5" lang="en">
                        {c.en}
                      </td>
                      <td className="px-4 py-2.5 text-silver-600" lang="en">
                        /{c.slug}
                      </td>
                      <td className="px-4 py-2.5 tabular-nums">{counts(c.slug)}</td>
                      <td className="px-4 py-2.5">{c.visible ? <StatusPill tone="good">{C.visible}</StatusPill> : <StatusPill tone="neutral">{C.hidden}</StatusPill>}</td>
                      <td className="px-4 py-2.5">
                        <div className="flex justify-end gap-1">
                          <Button
                            size="sm"
                            variant="ghost"
                            aria-label={`${c[lang]} — ${c.visible ? C.hide : C.show}`}
                            title={c.visible ? C.hide : C.show}
                            onClick={() => run(() => backend.updateCategory(c.slug, { visible: !c.visible }), c.visible ? C.hiddenToast : C.shownToast)}
                          >
                            {c.visible ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            aria-label={C.rename(c[lang])}
                            onClick={() => {
                              setNames({ hi: c.hi, en: c.en });
                              setEditing(c);
                            }}
                          >
                            <Pencil aria-hidden="true" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <Modal open={!!editing} onClose={() => setEditing(null)} title={C.renameTitle}>
              <form
                className="flex flex-col gap-4"
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!editing || !names.hi.trim() || !names.en.trim()) return;
                  if (await run(() => backend.updateCategory(editing.slug, { hi: names.hi.trim(), en: names.en.trim() }), C.renamed)) setEditing(null);
                }}
              >
                <Field label={C.nameHi} htmlFor={`${uid}-hi`} required>
                  <Input id={`${uid}-hi`} value={names.hi} onChange={(e) => setNames((n) => ({ ...n, hi: e.target.value }))} maxLength={40} />
                </Field>
                <Field label={C.nameEn} htmlFor={`${uid}-en`} required>
                  <Input id={`${uid}-en`} lang="en" value={names.en} onChange={(e) => setNames((n) => ({ ...n, en: e.target.value }))} maxLength={40} />
                </Field>
                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setEditing(null)}>
                    {t.common.cancel}
                  </Button>
                  <Button type="submit" disabled={!names.hi.trim() || !names.en.trim()}>
                    {t.common.save}
                  </Button>
                </div>
              </form>
            </Modal>
          </>
        );
      }}
    </RequirePermission>
  );
}
