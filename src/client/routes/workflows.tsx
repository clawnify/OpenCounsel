import { useEffect, useState } from "react";
import { Download, Trash2 } from "lucide-react";
import { api, type Pack, type Workflow } from "../api";
import { Badge, Button, Card, Chip, Empty, IconButton, Label, SectionTitle, Skeleton, Toolbar, Zone } from "../components/ui";

export default function Workflows() {
  const [workflows, setWorkflows] = useState<Workflow[] | null>(null);
  const [packs, setPacks] = useState<Pack[]>([]);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  async function load() {
    const [w, p] = await Promise.all([api.workflows(), api.packs()]);
    setWorkflows(w.workflows);
    setPacks(p.packs);
  }

  useEffect(() => {
    void load().catch((e) => setError((e as Error).message));
  }, []);

  async function importPack(id: string) {
    setBusy(id);
    try {
      await api.importPack(id);
      await load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy("");
    }
  }

  const imported = new Set((workflows ?? []).map((w) => w.source_pack).filter(Boolean));

  return (
    <>
      <Toolbar title="Workflows" subtitle="Column sets your team reuses across matters" />

      <div className="space-y-6 p-6">
        {error ? <p className="text-sm text-danger">{error}</p> : null}

        <section>
          <SectionTitle count={workflows ? `${packs.length} available` : undefined}>Library</SectionTitle>
          <p className="-mt-1.5 mb-3 max-w-3xl text-sm text-muted">
              Practitioner-authored review criteria, published under the MIT licence by{" "}
              <a className="link" href="https://github.com/Open-Legal-Products/mike-workflows">
                Open Legal Products
              </a>
              . Importing copies a set into your workflows, where it is yours to edit.
          </p>
          <div className="-mx-6 divide-y divide-border border-y border-border">
            {!workflows
              ? [0, 1, 2].map((i) => (
                  <div key={i} className="flex min-h-12 items-center gap-3 px-6 py-2">
                    <Skeleton className="w-56" />
                    <Skeleton className="ml-auto w-16" />
                  </div>
                ))
              : null}
            {packs.map((p) => (
              <div key={p.id} className="flex min-h-12 items-center gap-3 px-6 py-2">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate">{p.name}</span>
                    <Chip>{p.column_count} columns</Chip>
                    {p.jurisdictions && p.jurisdictions !== "General" ? <Chip>{p.jurisdictions}</Chip> : null}
                  </div>
                  <p className="mt-0.5 line-clamp-1 text-[0.8125rem] text-muted">{p.practice}</p>
                </div>
                {imported.has(p.id) ? (
                  <Badge tone="success">imported</Badge>
                ) : (
                  <Button onClick={() => void importPack(p.id)} disabled={busy === p.id}>
                    <Download className="size-4" />
                    {busy === p.id ? "Importing…" : "Import"}
                  </Button>
                )}
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-4">
          <SectionTitle count={workflows ? workflows.length : undefined}>Your workflows</SectionTitle>
          {workflows && workflows.length === 0 ? (
            <Empty
              title="No workflows of your own yet."
              hint="Import one from the library above, or open a review that worked and choose “Save as workflow”."
            />
          ) : (
            (workflows ?? []).map((w) => (
              <Card key={w.id}>
                <Zone>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="text-[1.0625rem] font-semibold">{w.name}</h2>
                      {w.description ? <p className="mt-0.5 text-sm text-muted">{w.description}</p> : null}
                      {w.source_url ? (
                        <p className="mt-1 text-[0.8125rem] text-muted">
                          {w.author} ·{" "}
                          <a className="link" href={w.source_url}>
                            {w.license}
                          </a>
                        </p>
                      ) : null}
                    </div>
                    <IconButton
                      title={`Delete ${w.name}`}
                      onClick={async () => {
                        await api.deleteWorkflow(w.id);
                        await load();
                      }}
                    >
                      <Trash2 className="size-4" />
                    </IconButton>
                  </div>
                </Zone>
                <Zone>
                  <Label right={`${w.columns.length} columns`}>Questions</Label>
                  <ol className="mt-2 space-y-2">
                    {w.columns.map((col) => (
                      <li key={col.key} className="text-sm">
                        <div className="flex items-start gap-2">
                          <Chip>{col.type && col.type !== "text" ? col.type.replace("_", " ") : col.key}</Chip>
                          <span className="min-w-0 flex-1 font-medium">{col.question}</span>
                        </div>
                        {col.hint ? <p className="mt-0.5 line-clamp-2 pl-1 text-[0.8125rem] text-muted">{col.hint}</p> : null}
                      </li>
                    ))}
                  </ol>
                </Zone>
              </Card>
            ))
          )}
        </section>
      </div>
    </>
  );
}
