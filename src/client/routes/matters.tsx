import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Briefcase, Building2, FileText, ListChecks, Plus, Search } from "lucide-react";
import { api, type Matter } from "../api";
import { Button, Empty, Field, Input, Modal, ModalFooter, Skeleton, Toolbar } from "../components/ui";

const TH = "h-8 px-3 font-medium whitespace-nowrap text-muted first:pl-4 last:pr-4";
const TD = "px-3 whitespace-nowrap first:pl-4 last:pr-4";

export default function Matters() {
  const [matters, setMatters] = useState<Matter[] | null>(null);
  const [search, setSearch] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");

  async function load(q = search) {
    try {
      const { matters } = await api.matters(`limit=50${q ? `&search=${encodeURIComponent(q)}` : ""}`);
      setMatters(matters);
    } catch (err) {
      setError((err as Error).message);
    }
  }

  useEffect(() => {
    void load("");
  }, []);

  async function create(form: HTMLFormElement) {
    const data = new FormData(form);
    await api.createMatter({
      name: String(data.get("name") ?? ""),
      client: String(data.get("client") ?? ""),
    });
    setCreating(false);
    await load();
  }

  const open = matters?.filter((m) => m.status === "open").length ?? 0;

  return (
    <>
      <Toolbar
        title="Matters"
        subtitle={matters ? `${matters.length} matter${matters.length === 1 ? "" : "s"} · ${open} open` : undefined}
      >
        <div className="relative hidden sm:block">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted" />
          <Input
            type="search"
            placeholder="Search matters…"
            aria-label="Search matters"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              void load(e.target.value);
            }}
            className="w-56 pl-8"
          />
        </div>
        <Button variant="primary" onClick={() => setCreating(true)}>
          <Plus className="size-4" />
          New matter
        </Button>
      </Toolbar>

      {/* Full width, no max-width cap: a table page is the table. */}
      <div>
        {error ? <p className="px-4 pt-4 text-sm text-danger">{error}</p> : null}

        {matters && matters.length === 0 && search ? (
          // A search with no matches is not an empty workspace: say what was
          // searched and offer to clear it, never the create action.
          <Empty
            title={`No matters match “${search}”`}
            hint="Search looks at the matter name and the client."
            action={
              <Button
                onClick={() => {
                  setSearch("");
                  void load("");
                }}
              >
                Clear search
              </Button>
            }
          />
        ) : matters && matters.length === 0 ? (
          <Empty
            title="No matters yet."
            hint="A matter holds the documents for one deal, case or client — open one to start."
            action={
              <Button variant="primary" onClick={() => setCreating(true)}>
                <Plus className="size-4" />
                New matter
              </Button>
            }
          />
        ) : (
          // The table runs on the white pane, edge to edge: its header row and
          // the row hairlines are its only frame. first:pl-4 / last:pr-4 put the
          // text on the toolbar's edges.
          <div className="overflow-x-auto">
            <table className="w-full text-[0.8125rem]">
              <thead>
                <tr className="border-b border-rule text-left">
                  <th className={TH}><span className="inline-flex items-center gap-1.5"><Briefcase className="size-3.5" />Matter</span></th>
                  <th className={TH}><span className="inline-flex items-center gap-1.5"><Building2 className="size-3.5" />Client</span></th>
                  <th className={`${TH} text-right`}><span className="inline-flex items-center gap-1.5"><FileText className="size-3.5" />Documents</span></th>
                  <th className={`${TH} text-right`}><span className="inline-flex items-center gap-1.5"><ListChecks className="size-3.5" />Reviews</span></th>
                </tr>
              </thead>
              <tbody>
                {matters === null
                  ? [0, 1, 2].map((i) => (
                      <tr key={i} className="h-8 border-b border-rule">
                        <td className={TD}><Skeleton className="w-48" /></td>
                        <td className={TD}><Skeleton className="w-32" /></td>
                        <td className={TD}><Skeleton className="ml-auto w-6" /></td>
                        <td className={TD}><Skeleton className="ml-auto w-6" /></td>
                      </tr>
                    ))
                  : matters.map((m) => (
                      <tr key={m.id} className="h-8 border-b border-rule hover:bg-sunken">
                        <td className={TD}>
                          <Link to={`/matters/${m.id}`} className="link">
                            {m.name}
                          </Link>
                        </td>
                        <td className={`${TD} text-muted`}>{m.client || "—"}</td>
                        <td className={`${TD} data text-right`}>{m.document_count ?? 0}</td>
                        <td className={`${TD} data text-right`}>{m.review_count ?? 0}</td>
                      </tr>
                    ))}
              </tbody>
              {matters && matters.length > 0 ? (
                <tfoot>
                  <tr className="h-8 text-muted">
                    <td className={TD} colSpan={2}>
                      Total
                    </td>
                    <td className={`${TD} data text-right`}>{matters.reduce((n, m) => n + (m.document_count ?? 0), 0)}</td>
                    <td className={`${TD} data text-right`}>{matters.reduce((n, m) => n + (m.review_count ?? 0), 0)}</td>
                  </tr>
                </tfoot>
              ) : null}
            </table>
          </div>
        )}
      </div>

      <Modal open={creating} onClose={() => setCreating(false)} title="New matter">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void create(e.currentTarget);
          }}
        >
          <div className="space-y-3 p-5">
            <Field label="Matter name">
              <Input name="name" required placeholder="e.g. Project Aurora — NDAs" />
            </Field>
            <Field label="Client">
              <Input name="client" placeholder="e.g. Northstar Biotech" />
            </Field>
          </div>
          <ModalFooter>
            <Button variant="ghost" onClick={() => setCreating(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Open matter
            </Button>
          </ModalFooter>
        </form>
      </Modal>
    </>
  );
}
