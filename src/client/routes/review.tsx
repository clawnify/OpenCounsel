import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Bookmark, CircleHelp, Download, FileText, Loader2, Play, Quote, TriangleAlert } from "lucide-react";
import { embedded } from "@clawnify/app/client";
import { api, type Cell, type Document, type Review } from "../api";
import {
  Badge,
  Button,
  buttonClass,
  Chip,
  Empty,
  Field,
  Input,
  Label,
  Modal,
  ModalFooter,
  Notice,
  SectionTitle,
  Skeleton,
  Toolbar,
} from "../components/ui";

export default function ReviewGrid() {
  const { id = "" } = useParams();
  const [review, setReview] = useState<Review | null>(null);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [cells, setCells] = useState<Cell[]>([]);
  const [open, setOpen] = useState<{ cell: Cell; document: Document; question: string } | null>(null);
  const [brief, setBrief] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState<string | null>(null);
  const [stalled, setStalled] = useState(false);
  const [error, setError] = useState("");

  async function load() {
    const r = await api.review(id);
    setReview(r);
    const [docs, cellPage] = await Promise.all([
      api.documents(r.matter_id, "limit=100"),
      api.cells(id, "limit=100"),
    ]);
    setDocuments(docs.documents.filter((d) => d.extract_status === "ready"));

    // The grid is documents × columns, so one page of cells is rarely the whole
    // grid. Walk the pages rather than showing a silently truncated review.
    let all = cellPage.cells;
    for (let page = 2; all.length < cellPage.total; page++) {
      const next = await api.cells(id, `limit=100&page=${page}`);
      if (!next.cells.length) break;
      all = all.concat(next.cells);
    }
    setCells(all);
  }

  useEffect(() => {
    void load().catch((e) => setError((e as Error).message));
  }, [id]);

  const byKey = new Map(cells.map((c) => [`${c.document_id}:${c.column_id}`, c]));
  const columns = review?.columns ?? [];
  const total = documents.length * columns.length;
  const filled = review ? review.answered + review.not_found + review.rejected : 0;

  /**
   * Whether the agent is still working, judged from the grid rather than from
   * the stored flag alone. A review whose every cell has a verdict is finished
   * no matter what its status column says — rows predating the status logic,
   * or a run that ended without a final post, would otherwise spin forever.
   */
  const isRunning = review?.status === "running" && (total === 0 || filled < total);

  /**
   * Watch the grid fill while the agent works.
   *
   * Dispatch is one-way by design: the agent reports progress by posting cells
   * back here, so there is no job to ask the platform about — the cells table
   * *is* the progress. Polling it is what turns "I pressed Run and nothing
   * happened" into a review the user can watch complete.
   *
   * The cheap call (counts only) runs on the interval; the expensive one (the
   * whole grid) only when those counts actually moved.
   */
  useEffect(() => {
    if (!isRunning) return;
    const startedAt = Date.now();
    const timer = setInterval(async () => {
      // Don't poll an abandoned tab forever; a review that has gone quiet for
      // half an hour needs a human, not another request.
      if (Date.now() - startedAt > 30 * 60_000) {
        clearInterval(timer);
        // Stop claiming to be watching. A spinner that spins forever over a
        // dead agent tells the user the same lie as showing nothing at all.
        setStalled(true);
        return;
      }
      try {
        const next = await api.review(id);
        const moved = next.answered + next.not_found + next.rejected !== filled;
        setReview(next);
        if (moved) await load();
      } catch {
        // Transient — keep watching rather than tearing the page down.
      }
    }, 5_000);
    return () => clearInterval(timer);
  }, [isRunning, filled, id]);

  async function run() {
    setError("");
    try {
      const result = await api.runReview(id);
      if (result.dispatched) {
        setStalled(false);
        // The server marks the review running on a successful dispatch, so
        // reloading is what raises the progress banner — the user gets an
        // answer to "did that do anything?" in the same click.
        await load();
        setError("");
      } else {
        // Dispatch is unavailable (running off-platform, or the org has more
        // than one agent). The brief is still the deliverable — show it so the
        // user can paste it into chat instead of hitting a dead end.
        setBrief(result.brief);
        if (result.error) setError(result.error);
      }
    } catch (err) {
      setError((err as Error).message);
    }
  }

  /**
   * A review is named for an occasion ("NDA review — round 1"); a workflow is
   * named for a document type ("NDA review"), because it is going to be picked
   * from a list months later. Strip the occasion to suggest a reusable name,
   * then let the user correct it — saving silently under the review's own name
   * produces a library nobody can navigate.
   */
  function suggestedWorkflowName(reviewName: string): string {
    return reviewName.replace(/\s*[—-]\s*(round|pass|v)\s*\d+\s*$/i, "").trim() || reviewName;
  }

  async function saveAsWorkflow(name: string) {
    await api.createWorkflow({
      name,
      from_review_id: id,
      description: `${review?.columns.length ?? 0} columns, saved from a review that worked.`,
    });
    setSaving(false);
    setSaved(name);
  }


  return (
    <>
      <Toolbar
        title={review?.name ?? "Review"}
        back={{ to: review ? `/matters/${review.matter_id}` : "/matters", label: "Matter" }}
        subtitle={
          review
            ? `${review.answered} answered · ${review.not_found} not addressed · ${review.rejected} unresolved of ${total}`
            : undefined
        }
      >
        <Button
          onClick={() => setSaving(true)}
          title="Reuse this review's questions on the next matter"
        >
          <Bookmark className="size-4" />
          Save as workflow
        </Button>
        <a href={`/api/reviews/${id}/export.csv`} download className={buttonClass("secondary")}>
          <Download className="size-4" />
          CSV
        </a>
        <Button variant="primary" onClick={run}>
          <Play className="size-4" />
          Run review
        </Button>
      </Toolbar>

      <div className="p-6">
        {error ? <p className="mb-4 text-sm text-danger">{error}</p> : null}

        {isRunning && !stalled ? (
          <div className="mb-4">
            <Notice icon={<Loader2 className="size-4 animate-spin" />}>
              <strong className="font-semibold text-foreground">Your agent is reviewing.</strong>{" "}
              <span className="data">{filled}</span> of <span className="data">{total}</span> cells so far — this page
              updates itself as answers arrive.
            </Notice>
          </div>
        ) : null}

        {isRunning && stalled ? (
          <div className="mb-4">
            <Notice tone="warning" icon={<TriangleAlert className="size-4" />}>
              <strong className="font-semibold">No answers for a while.</strong> {filled} of {total} cells were filled
              before your agent went quiet. Run the review again to pick up where it stopped — answers already stored
              are kept.
            </Notice>
          </div>
        ) : null}

        {review && review.rejected > 0 ? (
          <div className="mb-4">
            <Notice tone="danger" icon={<TriangleAlert className="size-4" />}>
              <strong className="font-semibold">{review.rejected} unresolved</strong> — an answer was offered but its
              quote could not be found in the document, so it is not shown as an answer. Run the review again to retry
              those cells.
            </Notice>
          </div>
        ) : null}

        {!review ? (
          // Loading: the grid's shape, so the page does not flash "nothing to review".
          error ? null : <div className="-mx-6 divide-y divide-rule border-y border-rule">
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex h-12 items-center gap-6 px-6">
                <Skeleton className="w-48" />
                <Skeleton className="w-24" />
                <Skeleton className="w-24" />
                <Skeleton className="w-40" />
              </div>
            ))}
          </div>
        ) : documents.length === 0 || columns.length === 0 ? (
          <Empty
            title="Nothing to review yet."
            hint="A review needs at least one readable document and one column."
            action={
              <Link to={`/matters/${review.matter_id}`} className={buttonClass("secondary")}>
                <FileText className="size-4" />
                Open the matter
              </Link>
            }
          />
        ) : (
          // Full-bleed: the grid IS this page. Wrapping it in a card would add
          // a redundant frame and steal width from the one thing being read.
          <>
            <SectionTitle count={`${documents.length} × ${columns.length}`}>Review grid</SectionTitle>
            {/* -mx-6 so the row hairlines reach both edges; the first and last
                cells put the text back on the page's 24px edges. Column rules
                stay: a review is a spreadsheet of long answers, often 20 wide. */}
            <div className="-mx-6 overflow-x-auto">
              <table className="w-full border-collapse text-[0.8125rem]">
                <thead>
                  <tr className="border-y border-rule text-left">
                    <th className="sticky left-0 z-[1] min-w-56 bg-surface py-2 pr-3 pl-6 align-top font-medium text-muted">
                      <span className="inline-flex items-center gap-1.5">
                        <FileText className="size-3.5 shrink-0" />
                        Document
                      </span>
                    </th>
                    {columns.map((col) => (
                      <th
                        key={col.id}
                        className="min-w-56 border-l border-rule px-3 py-2 align-top font-medium text-muted last:pr-6"
                        title={col.question}
                      >
                        <span className="flex items-start gap-1.5">
                          <CircleHelp className="mt-0.5 size-3.5 shrink-0" />
                          {col.question}
                        </span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {documents.map((doc) => (
                    <tr key={doc.id} className="border-b border-rule">
                      <td className="sticky left-0 z-[1] bg-surface py-2 pr-3 pl-6">
                        <span className="line-clamp-2">{doc.name}</span>
                      </td>
                      {columns.map((col) => {
                        const cell = byKey.get(`${doc.id}:${col.id}`);
                        return (
                          <td key={col.id} className="border-l border-rule px-3 py-2 align-top last:pr-6">
                            <CellView
                              cell={cell}
                              type={col.type}
                              onOpen={() => cell && setOpen({ cell, document: doc, question: col.question })}
                            />
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      <CitationModal open={open} onClose={() => setOpen(null)} />

      <Modal open={saving} onClose={() => setSaving(false)} title="Save as workflow">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const name = String(new FormData(e.currentTarget).get("name") ?? "").trim();
            if (name) void saveAsWorkflow(name);
          }}
        >
          <div className="space-y-3 p-5">
            <p className="text-sm text-muted">
              Saves this review's {columns.length} questions — not its answers — so the next matter can start from
              them in one click.
            </p>
            <Field label="Workflow name" hint="Name it for the document type, not this matter.">
              <Input name="name" required defaultValue={suggestedWorkflowName(review?.name ?? "")} />
            </Field>
          </div>
          <ModalFooter>
            <Button variant="ghost" onClick={() => setSaving(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Save workflow
            </Button>
          </ModalFooter>
        </form>
      </Modal>

      <Modal open={saved !== null} onClose={() => setSaved(null)} title="Saved">
        <div className="p-5 text-sm">
          <p>
            <strong className="font-semibold">{saved}</strong> is now in your workflows. Starting a review on any
            matter can begin from it.
          </p>
        </div>
        <ModalFooter>
          <Button variant="ghost" onClick={() => setSaved(null)}>
            Close
          </Button>
          <Link to="/workflows" className={buttonClass("primary")}>
            View workflows
          </Link>
        </ModalFooter>
      </Modal>

      <Modal open={brief !== null} onClose={() => setBrief(null)} title="Hand this to your agent">
        <div className="p-5">
          <p className="mb-2 text-sm text-muted">
            This app could not reach an agent directly. Paste the brief below into your agent's chat.
          </p>
          <pre className="max-h-80 overflow-auto rounded-sm bg-sunken p-3 text-xs leading-relaxed whitespace-pre-wrap">
            {brief}
          </pre>
        </div>
        <ModalFooter>
          <Button variant="ghost" onClick={() => setBrief(null)}>
            Close
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              void navigator.clipboard.writeText(brief ?? "");
              setBrief(null);
            }}
          >
            Copy brief
          </Button>
        </ModalFooter>
      </Modal>
    </>
  );
}

/**
 * One cell. The three states are visually distinct on purpose: a verified
 * answer, an honest "the document doesn't say", and a claim whose evidence
 * failed the check. The third must never look like the first.
 */
/**
 * The ten category families from the design system (tint fill, text role),
 * which hold their contrast in dark mode too. A categorical *data* value always
 * hashes to the same family, so "Mutual" reads the same in every row and the
 * eye can scan a column without reading it. This is the one place chroma is
 * welcome — it is data, not chrome. Written out whole so the classes are built.
 */
const PILL_COLORS = [
  "bg-cat-0-tint text-cat-0-text", "bg-cat-1-tint text-cat-1-text", "bg-cat-2-tint text-cat-2-text",
  "bg-cat-3-tint text-cat-3-text", "bg-cat-4-tint text-cat-4-text", "bg-cat-5-tint text-cat-5-text",
  "bg-cat-6-tint text-cat-6-text", "bg-cat-7-tint text-cat-7-text", "bg-cat-8-tint text-cat-8-text",
  "bg-cat-9-tint text-cat-9-text",
] as const;

function pillColor(value: string) {
  let hash = 0;
  for (let i = 0; i < value.length; i++) hash = ((hash << 5) - hash + value.charCodeAt(i)) | 0;
  return PILL_COLORS[Math.abs(hash) % PILL_COLORS.length];
}

/**
 * Short, enumerable answers ("Mutual", "New York") read as categories and get a
 * pill; a sentence does not. The imported column sets declare most of these as
 * plain text rather than an enum, so this is decided by the shape of the answer
 * rather than by the column's type.
 */
function isCategorical(value: string, type?: string): boolean {
  if (type === "enum" || type === "boolean") return true;
  if (type && type !== "text") return false;
  return value.length <= 24 && !/[.;:]/.test(value) && value.split(/\s+/).length <= 3;
}

function CellView({ cell, type, onOpen }: { cell?: Cell; type?: string; onOpen: () => void }) {
  if (!cell) return <span className="text-muted">—</span>;

  if (cell.status === "not_found") {
    return <span className="text-muted italic">not addressed</span>;
  }

  if (cell.status === "rejected") {
    return (
      <button onClick={onOpen} className="group text-left" aria-label="Show why this answer was rejected">
        <Badge tone="danger">
          <TriangleAlert className="size-3" />
          unresolved
        </Badge>
        <span className="mt-1 line-clamp-2 block text-xs text-muted">{cell.rejected_reason}</span>
      </button>
    );
  }

  return (
    <button onClick={onOpen} className="w-full text-left" aria-label="Show the citation for this answer">
      <AnswerValue value={cell.value} type={type} />
      <span className="link mt-1 inline-flex items-center gap-1 text-xs">
        <Quote className="size-3" />
        p.{cell.page_no}
      </span>
    </button>
  );
}

function AnswerValue({ value, type }: { value: string; type?: string }) {
  if (!value) return <span className="block text-muted">—</span>;

  if (type === "bulleted_list") {
    // Imported packs ask for lists on 9 of 11 column sets; agents write them as
    // newline- or dash-separated text, so render whichever arrives.
    const items = value
      .split(/\n+|(?:^|\s)[-•]\s+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (items.length > 1) {
      return (
        <ul className="list-disc space-y-0.5 pl-4 text-foreground">
          {items.map((item, i) => (
            <li key={i}>{item}</li>
          ))}
        </ul>
      );
    }
  }

  if (isCategorical(value, type)) {
    return (
      <span className={`inline-flex h-5 items-center rounded-full px-2 font-medium whitespace-nowrap ${pillColor(value.toLowerCase())}`}>
        {value}
      </span>
    );
  }

  return <span className="block text-foreground">{value}</span>;
}

/** The evidence behind one cell — the reason to trust the grid at all. */
function CitationModal({
  open,
  onClose,
}: {
  open: { cell: Cell; document: Document; question: string } | null;
  onClose: () => void;
}) {
  const [showPage, setShowPage] = useState(false);
  const [pageText, setPageText] = useState<string | null>(null);
  const [pageError, setPageError] = useState("");
  const pageDoc = open?.document.id;
  const pageNo = open?.cell.page_no;

  useEffect(() => {
    setShowPage(false);
    setPageText(null);
    setPageError("");
  }, [pageDoc, pageNo]);

  useEffect(() => {
    if (!showPage || !pageDoc || !pageNo || pageText !== null) return;
    api
      .pages(pageDoc, pageNo, 1)
      .then((result) => setPageText(result.pages[0]?.text ?? ""))
      .catch((err) => setPageError((err as Error).message));
  }, [showPage, pageDoc, pageNo, pageText]);

  if (!open) return null;
  const { cell, document: doc, question } = open;

  return (
    <Modal open onClose={onClose} title={question}>
      <div className="space-y-4 p-5">
        <div>
          <Label>Answer</Label>
          <p className="mt-1 text-sm">
            {cell.status === "rejected" ? <span className="text-muted italic">not shown — evidence failed</span> : cell.value}
          </p>
        </div>

        <div>
          <Label right={cell.page_no ? `page ${cell.page_no}` : undefined}>Cited passage</Label>
          <blockquote className="mt-1.5 rounded-sm bg-sunken px-3 py-2 text-sm">
            {cell.quote || "— none given —"}
          </blockquote>
        </div>

        {cell.status === "rejected" ? (
          <div className="rounded-sm bg-danger-tint px-3 py-2">
            <p className="text-[0.8125rem] font-medium text-danger">Why it was rejected</p>
            <p className="mt-0.5 text-sm text-danger">{cell.rejected_reason}</p>
          </div>
        ) : null}

        {showPage ? (
          <div>
            <Label right={cell.page_no ? `page ${cell.page_no}` : undefined}>Source text</Label>
            {pageError ? (
              <p className="mt-1 text-[0.8125rem] text-danger">{pageError}</p>
            ) : pageText === null ? (
              <div className="mt-2.5 space-y-2">
                <Skeleton className="w-full" />
                <Skeleton className="w-5/6" />
                <Skeleton className="w-2/3" />
              </div>
            ) : (
              <pre className="mt-1.5 max-h-72 overflow-auto rounded-sm bg-sunken p-3 font-sans text-[0.8125rem] whitespace-pre-wrap">
                {pageText || "This page has no extracted text."}
              </pre>
            )}
          </div>
        ) : null}

        <div className="flex items-center gap-2">
          <Chip>{doc.name}</Chip>
          {cell.status === "answered" ? <Badge tone="success">quote verified in source</Badge> : null}
        </div>
      </div>
      <ModalFooter>
        <Button variant="ghost" onClick={onClose}>
          Close
        </Button>
        {embedded ? (
          // New tabs are blocked inside the dashboard, so read the page here.
          <Button variant="primary" onClick={() => setShowPage(!showPage)} disabled={!cell.page_no}>
            {showPage ? "Hide page" : "Show page"}
          </Button>
        ) : (
          <a href={`/api/documents/${doc.id}/file`} target="_blank" rel="noreferrer" className={buttonClass("primary")}>
            Open document
          </a>
        )}
      </ModalFooter>
    </Modal>
  );
}
