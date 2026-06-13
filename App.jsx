import { useState, useEffect, useRef } from "react";
import axios from "axios";
import { downloadBookPDF } from "./pdfExport";

const API = "http://localhost:5000";

const PURPLE_50  = "#EEEDFE";
const PURPLE_100 = "#CECBF6";
const PURPLE_200 = "#AFA9EC";
const PURPLE_400 = "#7F77DD";
const PURPLE_600 = "#534AB7";
const PURPLE_800 = "#3C3489";

const TEAL_50    = "#E1F5EE";
const TEAL_200   = "#5DCAA5";
const TEAL_400   = "#1D9E75";
const TEAL_600   = "#0F6E56";

const CORAL_50   = "#FAECE7";
const CORAL_200  = "#F0997B";
const CORAL_400  = "#D85A30";

const AMBER_50   = "#FAEEDA";
const AMBER_200  = "#EF9F27";
const AMBER_400  = "#BA7517";

const ACCENT_SCHEMES = {
  purple: { bg: PURPLE_50, border: PURPLE_200, dot: PURPLE_400, text: PURPLE_800 },
  teal:   { bg: TEAL_50,   border: TEAL_200,   dot: TEAL_400,   text: TEAL_600 },
  coral:  { bg: CORAL_50,  border: CORAL_200,  dot: CORAL_400,  text: "#712B13" },
  amber:  { bg: AMBER_50,  border: AMBER_200,  dot: AMBER_400,  text: "#633806" },
};
const ACCENT_KEYS = ["purple", "teal", "coral", "amber"];

const STATUS_COLORS = {
  pending:                { bg: AMBER_50,  text: AMBER_400,  label: "Pending" },
  outline_pending:        { bg: PURPLE_50, text: PURPLE_600, label: "Generating outline" },
  waiting_outline_review: { bg: AMBER_50,  text: AMBER_400,  label: "Awaiting outline review" },
  outline_approved:       { bg: TEAL_50,   text: TEAL_600,   label: "Outline approved" },
  writing:                { bg: PURPLE_50, text: PURPLE_600, label: "Writing chapters" },
  waiting_final_review:   { bg: AMBER_50,  text: AMBER_400,  label: "Awaiting final review" },
  complete:               { bg: TEAL_50,   text: TEAL_600,   label: "Complete" },
  approved:               { bg: TEAL_50,   text: TEAL_600,   label: "Approved" },
  pending_review:         { bg: AMBER_50,  text: AMBER_400,  label: "Pending review" },
  regenerating:           { bg: PURPLE_50, text: PURPLE_600, label: "Regenerating" },
  error:                  { bg: CORAL_50,  text: CORAL_400,  label: "Error" },
};

function useInView(ref) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!ref.current) return;
    const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) setVisible(true); }, { threshold: 0.05 });
    obs.observe(ref.current);
    return () => obs.disconnect();
  }, []);
  return visible;
}

function FadeIn({ children, delay = 0, style = {} }) {
  const ref = useRef();
  const visible = useInView(ref);
  return (
    <div ref={ref} style={{
      opacity: visible ? 1 : 0,
      transform: visible ? "translateY(0)" : "translateY(20px)",
      transition: `opacity 0.5s ease ${delay}s, transform 0.5s ease ${delay}s`,
      ...style,
    }}>
      {children}
    </div>
  );
}

function StatusBadge({ status }) {
  const s = STATUS_COLORS[status] || { bg: AMBER_50, text: AMBER_400, label: status };
  return (
    <span style={{
      background: s.bg, color: s.text,
      fontSize: "11px", fontWeight: "500", padding: "3px 10px",
      borderRadius: "100px", whiteSpace: "nowrap",
    }}>
      {s.label}
    </span>
  );
}

function SpinnerRing({ color = "white" }) {
  return (
    <svg width="16" height="16" viewBox="0 0 20 20" style={{ animation: "spin 1s linear infinite", flexShrink: 0 }}>
      <circle cx="10" cy="10" r="8" fill="none" stroke={color + "44"} strokeWidth="2" />
      <path d="M10 2 A8 8 0 0 1 18 10" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function Card({ children, style = {} }) {
  return (
    <div style={{
      background: "#ffffff",
      border: "0.5px solid #e5e7eb",
      borderRadius: "12px",
      overflow: "hidden", ...style,
    }}>
      {children}
    </div>
  );
}

function CardHeader({ title, subtitle, accent = "purple", right }) {
  const s = ACCENT_SCHEMES[accent];
  return (
    <div style={{
      background: s.bg, borderBottom: `0.5px solid ${s.border}`,
      padding: "1.25rem 2rem",
      display: "flex", alignItems: "center", justifyContent: "space-between",
    }}>
      <div>
        <h3 style={{ margin: 0, fontSize: "16px", fontWeight: "500", color: "#111827" }}>{title}</h3>
        {subtitle && <p style={{ margin: "2px 0 0", fontSize: "12px", color: s.text }}>{subtitle}</p>}
      </div>
      {right}
    </div>
  );
}

function Btn({ children, onClick, disabled, variant = "primary", size = "md", loading }) {
  const styles = {
    primary: { background: `linear-gradient(135deg, ${PURPLE_600}, ${PURPLE_400})`, color: "white", border: "none" },
    success: { background: TEAL_400, color: "white", border: "none" },
    danger:  { background: CORAL_400, color: "white", border: "none" },
    ghost:   { background: "transparent", color: "#6b7280", border: "0.5px solid #d1d5db" },
    teal:    { background: TEAL_50, color: TEAL_600, border: `1px solid ${TEAL_400}` },
  };
  const pad = size === "sm" ? "6px 14px" : "10px 20px";
  const fs  = size === "sm" ? "13px" : "14px";
  return (
    <button onClick={onClick} disabled={disabled || loading} style={{
      ...styles[variant],
      padding: pad, fontSize: fs, fontWeight: "500",
      borderRadius: "8px", cursor: disabled || loading ? "not-allowed" : "pointer",
      fontFamily: "inherit", opacity: disabled ? 0.5 : 1,
      display: "inline-flex", alignItems: "center", gap: "6px",
      transition: "opacity 0.15s, transform 0.15s",
    }}>
      {loading && <SpinnerRing color={variant === "ghost" ? "#888" : "white"} />}
      {children}
    </button>
  );
}

function ProgressBar({ steps, current }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "0", marginBottom: "2rem" }}>
      {steps.map((s, i) => {
        const done   = i < current;
        const active = i === current;
        return (
          <div key={i} style={{ display: "flex", alignItems: "center", flex: i < steps.length - 1 ? 1 : "none" }}>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "6px" }}>
              <div style={{
                width: "28px", height: "28px", borderRadius: "50%",
                background: done ? TEAL_400 : active ? PURPLE_400 : "#f3f4f6",
                border: `2px solid ${done ? TEAL_400 : active ? PURPLE_400 : "#e5e7eb"}`,
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: "11px", fontWeight: "500",
                color: done || active ? "white" : "#9ca3af",
                transition: "all 0.4s ease", flexShrink: 0,
              }}>
                {done ? "✓" : i + 1}
              </div>
              <span style={{
                fontSize: "11px", whiteSpace: "nowrap",
                color: done ? TEAL_600 : active ? PURPLE_600 : "#9ca3af",
                fontWeight: active ? "500" : "400",
              }}>{s}</span>
            </div>
            {i < steps.length - 1 && (
              <div style={{
                flex: 1, height: "2px", margin: "0 4px", marginBottom: "18px",
                background: done ? TEAL_400 : "#e5e7eb",
                transition: "background 0.4s ease",
              }} />
            )}
          </div>
        );
      })}
    </div>
  );
}

function NotesBox({ label, value, onChange, placeholder }) {
  return (
    <div style={{ marginBottom: "1rem" }}>
      {label && <label style={{ display: "block", fontSize: "12px", fontWeight: "500", color: "#6b7280", marginBottom: "6px", letterSpacing: "0.06em", textTransform: "uppercase" }}>{label}</label>}
      <textarea
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder || "Add editor notes…"}
        rows={3}
        style={{
          width: "100%", boxSizing: "border-box", padding: "10px 12px",
          fontSize: "14px", background: "#f9fafb",
          border: "0.5px solid #d1d5db",
          borderRadius: "8px", color: "#111827",
          resize: "vertical", fontFamily: "inherit", lineHeight: "1.6",
        }}
      />
    </div>
  );
}

function downloadBook(book, outline, chapters) {
  const lines = [];
  lines.push(book.title.toUpperCase());
  lines.push("=".repeat(book.title.length));
  lines.push("");
  lines.push("Generated with AI · " + new Date().toLocaleDateString());
  lines.push("");
  lines.push("─".repeat(50));
  lines.push("TABLE OF CONTENTS");
  lines.push("─".repeat(50));
  lines.push(outline);
  lines.push("");

  chapters.forEach(ch => {
    lines.push("─".repeat(50));
    lines.push(`CHAPTER ${ch.chapter_number}: ${ch.title || ""}`);
    lines.push("─".repeat(50));
    lines.push("");
    lines.push(ch.content);
    lines.push("");
  });

  const blob = new Blob([lines.join("\n")], { type: "text/plain" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${book.title.replace(/\s+/g, "_")}.txt`;
  a.click();
  URL.revokeObjectURL(url);
}


function NewBookView({ onCreated }) {
  const [title, setTitle]     = useState("");
  const [notes, setNotes]     = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState("");

  const submit = async () => {
    if (!title.trim()) return;
    setLoading(true);
    setError("");
    try {
      const res = await axios.post(`${API}/generate-book`, { title, notes });
      onCreated(res.data);
    } catch (e) {
      setError(e.response?.data?.error || e.message);
    }
    setLoading(false);
  };

  return (
    <FadeIn>
      <Card>
        <div style={{ position: "relative", overflow: "hidden", padding: "2rem" }}>
          <div style={{
            position: "absolute", top: 0, left: 0, right: 0, height: "3px",
            background: `linear-gradient(90deg, ${PURPLE_400}, ${TEAL_400}, ${CORAL_400}, ${AMBER_400})`,
          }} />
          <h2 style={{ margin: "0 0 1.5rem", fontSize: "22px", fontWeight: "500" }}>
            Start a new book
          </h2>

          <div style={{ marginBottom: "1.25rem" }}>
            <label style={{ display: "block", fontSize: "12px", fontWeight: "500", color: "#6b7280", marginBottom: "8px", letterSpacing: "0.06em", textTransform: "uppercase" }}>
              Book title
            </label>
            <input
              placeholder="e.g. The Future of Artificial Intelligence"
              value={title}
              onChange={e => setTitle(e.target.value)}
              onKeyDown={e => e.key === "Enter" && !loading && submit()}
              style={{
                width: "100%", boxSizing: "border-box", padding: "10px 14px",
                fontSize: "15px", background: "#f9fafb",
                border: "0.5px solid #d1d5db",
                borderRadius: "8px", color: "#111827", fontFamily: "inherit",
              }}
            />
          </div>

          <div style={{ marginBottom: "1.75rem" }}>
            <label style={{ display: "block", fontSize: "12px", fontWeight: "500", color: "#6b7280", marginBottom: "8px", letterSpacing: "0.06em", textTransform: "uppercase" }}>
              Notes & themes
            </label>
            <textarea
              placeholder="Key topics, tone, target audience, themes to explore…"
              value={notes}
              onChange={e => setNotes(e.target.value)}
              rows={4}
              style={{
                width: "100%", boxSizing: "border-box", padding: "10px 14px",
                fontSize: "15px", background: "#f9fafb",
                border: "0.5px solid #d1d5db",
                borderRadius: "8px", color: "#111827",
                resize: "vertical", fontFamily: "inherit", lineHeight: "1.6",
              }}
            />
          </div>

          {error && <p style={{ color: CORAL_400, fontSize: "14px", marginBottom: "1rem" }}>Error: {error}</p>}

          <Btn onClick={submit} loading={loading} disabled={!title.trim()}>
            ✦ Generate outline
          </Btn>
        </div>
      </Card>
    </FadeIn>
  );
}

function OutlineReviewView({ bookData, onDone }) {
  const [notes, setNotes]     = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState("");
  const outline = bookData.outline;

  const review = async (action) => {
    setLoading(true);
    setError("");
    try {
      const res = await axios.post(`${API}/review-outline`, {
        book_id: bookData.book.id,
        action,
        editor_notes: notes.trim() || "Regenerate the outline.",
      });
      onDone(res.data);
    } catch (e) {
      console.error("Outline review error:", e);
      setError(e.response?.data?.error || e.message || "Something went wrong");
    }
    setLoading(false);
  };

  return (
    <FadeIn>
      <div style={{ marginBottom: "1.5rem", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div>
          <h2 style={{ margin: 0, fontSize: "22px", fontWeight: "500" }}>Review outline</h2>
          <p style={{ margin: "4px 0 0", fontSize: "14px", color: "#6b7280" }}>
            "{bookData.book.title}"
          </p>
        </div>
        <StatusBadge status="waiting_outline_review" />
      </div>

      <Card style={{ marginBottom: "1.5rem" }}>
        <CardHeader title="Generated outline" accent="purple" />
        <div style={{ padding: "1.5rem 2rem" }}>
          {outline.split("\n").filter(l => l.trim()).map((line, i) => {
            const isChapter = line.match(/^chapter\s+\d+/i);
            return (
              <div key={i} style={{
                padding: "0.5rem 0",
                borderBottom: "0.5px solid #f3f4f6",
                display: "flex", gap: "12px", alignItems: "flex-start",
              }}>
                {isChapter && (
                  <div style={{ width: "8px", height: "8px", borderRadius: "50%", background: PURPLE_400, marginTop: "6px", flexShrink: 0 }} />
                )}
                <span style={{
                  fontSize: isChapter ? "14px" : "13px",
                  fontWeight: isChapter ? "500" : "400",
                  color: isChapter ? "#111827" : "#6b7280",
                  paddingLeft: isChapter ? 0 : "20px",
                }}>
                  {line}
                </span>
              </div>
            );
          })}
        </div>
      </Card>

      <Card>
        <CardHeader title="Editor review" subtitle="Approve to start writing chapters, or add notes and regenerate" accent="amber" />
        <div style={{ padding: "1.5rem 2rem" }}>
          <NotesBox
            label="Editor notes (optional)"
            value={notes}
            onChange={setNotes}
            placeholder="e.g. Add a chapter on ethics, make the tone more accessible…"
          />
          {error && <p style={{ color: CORAL_400, fontSize: "14px", marginBottom: "1rem" }}>Error: {error}</p>}
          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
            <Btn variant="success" onClick={() => review("approve")} loading={loading}>
              ✓ Approve — start writing chapters
            </Btn>
            <Btn variant="danger" onClick={() => review("regenerate")} loading={loading}>
              ↺ Regenerate with notes
            </Btn>
          </div>
        </div>
      </Card>
    </FadeIn>
  );
}

function ChapterReviewView({ bookData, onDone }) {
  const { book, outline, chapters } = bookData;
  const [notes, setNotes]       = useState({});
  const [loading, setLoading]   = useState({});
  const [expanded, setExpanded] = useState(null);
  const [error, setError]       = useState({});

  const review = async (chapterId, action, chapterNotes, isError) => {
    if (action === "regenerate" && !isError && !chapterNotes?.trim()) {
      setError(e => ({ ...e, [chapterId]: "Add editor notes describing what to change before regenerating." }));
      return;
    }
    setLoading(l => ({ ...l, [chapterId]: true }));
    setError(e => ({ ...e, [chapterId]: "" }));
    try {
      await axios.post(`${API}/review-chapter`, {
        chapter_id: chapterId,
        action,
        editor_notes: chapterNotes || "",
      });
      const res = await axios.get(`${API}/book/${book.id}`);
      onDone(res.data);
    } catch (e) {
      console.error("Chapter review error:", e);
      setError(err => ({ ...err, [chapterId]: e.response?.data?.error || e.message || "Something went wrong" }));
    }
    setLoading(l => ({ ...l, [chapterId]: false }));
  };

  const allApproved = chapters?.length > 0 && chapters?.every(c => c.status === "approved");

  const compile = async () => {
    try {
      const res = await axios.post(`${API}/compile-book`, { book_id: book.id });
      downloadBook(res.data.book, res.data.outline, res.data.chapters);
      onDone(res.data);
    } catch (e) {
      alert("Compile error: " + (e.response?.data?.error || e.message));
    }
  };

  const isWriting = book.status === "writing";
  const writtenCount = book.chapters_written || 0;
  const totalCount   = book.total_chapters || chapters?.length || 8;
  const currentChapterNo = Math.min(writtenCount + 1, totalCount);

  return (
    <FadeIn>
      <div style={{ marginBottom: "1.5rem", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "10px" }}>
        <div>
          <h2 style={{ margin: 0, fontSize: "22px", fontWeight: "500" }}>Review chapters</h2>
          <p style={{ margin: "4px 0 0", fontSize: "14px", color: "#6b7280" }}>
            "{book.title}" · {totalCount} chapters
          </p>
        </div>
        <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
          <StatusBadge status={book.status} />
          {allApproved && (
            <>
              <Btn variant="success" onClick={compile}>
                ↓ Download .txt
              </Btn>
              <Btn variant="teal" onClick={async () => {
                try {
                  const res = await axios.post(`${API}/compile-book`, { book_id: book.id });
                  downloadBookPDF(res.data.book, res.data.outline, res.data.chapters);
                  onDone(res.data);
                } catch (e) {
                  console.error("Compile/PDF error:", e);
                  alert("Compile error: " + (e.response?.data?.error || e.message));
                }
              }}>
                ↓ Download PDF
              </Btn>
            </>
          )}
        </div>
      </div>

      {isWriting && (
        <FadeIn style={{ marginBottom: "1.5rem" }}>
          <Card>
            <div style={{ padding: "1.25rem 2rem", display: "flex", alignItems: "center", gap: "14px" }}>
              <SpinnerRing color={PURPLE_400} />
              <div style={{ flex: 1 }}>
                <p style={{ margin: 0, fontSize: "14px", fontWeight: "500" }}>
                  Writing chapter {currentChapterNo} of {totalCount}…
                </p>
                <p style={{ margin: "2px 0 0", fontSize: "12px", color: "#9ca3af" }}>
                  {writtenCount} chapter{writtenCount === 1 ? "" : "s"} done so far. This can take a few minutes —
                  feel free to review finished chapters below while the rest are written.
                </p>
              </div>
              <span style={{ fontSize: "13px", fontWeight: "500", color: PURPLE_600, whiteSpace: "nowrap" }}>
                {writtenCount}/{totalCount}
              </span>
            </div>
            <div style={{ height: "4px", background: "#f3f4f6" }}>
              <div style={{
                height: "100%",
                width: `${(writtenCount / totalCount) * 100}%`,
                background: `linear-gradient(90deg, ${PURPLE_600}, ${PURPLE_400})`,
                transition: "width 0.4s ease",
              }} />
            </div>
          </Card>
        </FadeIn>
      )}

      {chapters?.map((ch, i) => {
        const scheme = ACCENT_SCHEMES[ACCENT_KEYS[i % 4]];
        const isOpen = expanded === ch.id;
        const isError = ch.status === "error";

        return (
          <FadeIn key={ch.id} delay={i * 0.05} style={{ marginBottom: "1rem" }}>
            <Card>
              <div style={{
                background: scheme.bg, borderBottom: `0.5px solid ${scheme.border}`,
                padding: "1rem 2rem",
                display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px",
              }}>
                <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                  <div style={{
                    width: "36px", height: "36px", borderRadius: "50%",
                    background: scheme.dot, flexShrink: 0,
                    display: "flex", alignItems: "center", justifyContent: "center",
                    color: "white", fontSize: "14px", fontWeight: "500",
                  }}>
                    {ch.chapter_number}
                  </div>
                  <div>
                    <p style={{ margin: 0, fontSize: "11px", color: scheme.text, textTransform: "uppercase", letterSpacing: "0.1em" }}>Chapter {ch.chapter_number}</p>
                    <h3 style={{ margin: 0, fontSize: "15px", fontWeight: "500" }}>{ch.title}</h3>
                  </div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <StatusBadge status={ch.status} />
                  <Btn variant="ghost" size="sm" onClick={() => setExpanded(isOpen ? null : ch.id)}>
                    {isOpen ? "Collapse" : "Review"}
                  </Btn>
                </div>
              </div>

              {isOpen && (
                <div style={{ padding: "1.5rem 2rem" }}>
                  <div style={{
                    maxHeight: "300px", overflowY: "auto",
                    background: isError ? CORAL_50 : "#f9fafb",
                    borderRadius: "8px",
                    padding: "1rem 1.25rem", marginBottom: "1.25rem",
                    border: `0.5px solid ${isError ? CORAL_200 : "#e5e7eb"}`,
                  }}>
                    {ch.content.split("\n\n").map((p, j) =>
                      p.trim() ? (
                        <p key={j} style={{ fontSize: "14px", lineHeight: "1.8", color: isError ? "#712B13" : "#6b7280", margin: "0 0 1rem" }}>
                          {p.trim()}
                        </p>
                      ) : null
                    )}
                  </div>

                  {ch.status !== "approved" && (
                    <>
                      <NotesBox
                        label="Editor notes"
                        value={notes[ch.id] || ""}
                        onChange={v => setNotes(n => ({ ...n, [ch.id]: v }))}
                        placeholder={isError ? "Optional — leave blank to just retry this chapter…" : "e.g. Make this chapter longer, add more examples…"}
                      />
                      {error[ch.id] && <p style={{ color: CORAL_400, fontSize: "13px", marginBottom: "0.75rem" }}>Error: {error[ch.id]}</p>}
                      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                        {!isError && (
                          <Btn variant="success" size="sm" onClick={() => review(ch.id, "approve", notes[ch.id])} loading={loading[ch.id]}>
                            ✓ Approve chapter
                          </Btn>
                        )}
                        <Btn
                          variant="danger" size="sm"
                          onClick={() => review(ch.id, "regenerate", notes[ch.id] || (isError ? "Regenerate this chapter — the previous attempt failed." : ""), isError)}
                          loading={loading[ch.id]}
                        >
                          ↺ {isError ? "Retry chapter" : "Regenerate with notes"}
                        </Btn>
                      </div>
                    </>
                  )}

                  {ch.status === "approved" && (
                    <div style={{ display: "flex", alignItems: "center", gap: "8px", color: TEAL_600, fontSize: "13px" }}>
                      <span>✓</span> Chapter approved
                      {ch.editor_notes && (
                        <span style={{ color: "#9ca3af" }}>· Notes: {ch.editor_notes}</span>
                      )}
                    </div>
                  )}
                </div>
              )}
            </Card>
          </FadeIn>
        );
      })}
    </FadeIn>
  );
}

function CompleteView({ bookData }) {
  const { book, outline, chapters } = bookData;
  return (
    <FadeIn>
      <div style={{ textAlign: "center", padding: "3rem 0 2rem" }}>
        <div style={{
          width: "64px", height: "64px", borderRadius: "50%",
          background: TEAL_50, border: `2px solid ${TEAL_400}`,
          display: "flex", alignItems: "center", justifyContent: "center",
          margin: "0 auto 1.5rem", fontSize: "24px", color: TEAL_600,
        }}>
          ✓
        </div>
        <h2 style={{ fontSize: "28px", fontWeight: "500", margin: "0 0 0.5rem" }}>
          Book complete!
        </h2>
        <p style={{ fontSize: "15px", color: "#6b7280", margin: "0 0 2rem" }}>
          "{book.title}" · {chapters?.length} chapters
        </p>
        <div style={{ display: "flex", gap: "10px", justifyContent: "center", flexWrap: "wrap" }}>
          <Btn variant="teal" onClick={() => downloadBook(book, outline, chapters)}>
            ↓ Download .txt
          </Btn>
          <Btn variant="teal" onClick={() => downloadBookPDF(book, outline, chapters)}>
            ↓ Download PDF
          </Btn>
        </div>
      </div>

      <div style={{ marginTop: "2rem" }}>
        {chapters?.map((ch, i) => {
          const scheme = ACCENT_SCHEMES[ACCENT_KEYS[i % 4]];
          return (
            <FadeIn key={ch.id || i} delay={i * 0.04} style={{ marginBottom: "1.5rem" }}>
              <Card>
                <div style={{ background: scheme.bg, borderBottom: `0.5px solid ${scheme.border}`, padding: "1.25rem 2rem", display: "flex", gap: "1rem", alignItems: "center" }}>
                  <div style={{ width: "40px", height: "40px", borderRadius: "50%", background: scheme.dot, display: "flex", alignItems: "center", justifyContent: "center", color: "white", fontSize: "15px", fontWeight: "500", flexShrink: 0 }}>
                    {ch.chapter_number}
                  </div>
                  <div>
                    <p style={{ margin: 0, fontSize: "11px", color: scheme.text, textTransform: "uppercase", letterSpacing: "0.1em" }}>Chapter {ch.chapter_number}</p>
                    <h3 style={{ margin: 0, fontSize: "16px", fontWeight: "500" }}>{ch.title}</h3>
                  </div>
                </div>
                <div style={{ padding: "1.5rem 2rem" }}>
                  {ch.content.split("\n\n").map((p, j) =>
                    p.trim() ? (
                      <p key={j} style={{ fontSize: "15px", lineHeight: "1.9", color: "#6b7280", margin: "0 0 1.25rem" }}>
                        {p.trim()}
                      </p>
                    ) : null
                  )}
                </div>
              </Card>
            </FadeIn>
          );
        })}
      </div>
    </FadeIn>
  );
}


export default function App() {
  const [view, setView]         = useState("new");
  const [bookData, setBookData] = useState(null);
  const [books, setBooks]       = useState([]);
  const [showList, setShowList] = useState(false);

  const fetchBooks = () => {
    axios.get(`${API}/books`).then(r => setBooks(r.data)).catch(() => {});
  };

  useEffect(() => { fetchBooks(); }, [view]);

  useEffect(() => {
    if (!bookData?.book?.id) return;
    if (bookData.book.status !== "writing") return;

    const interval = setInterval(async () => {
      try {
        const res = await axios.get(`${API}/book/${bookData.book.id}`);
        setBookData(res.data);
        if (res.data.book.status !== "writing") {
          clearInterval(interval);
        }
      } catch {
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [bookData?.book?.id, bookData?.book?.status]);

  const WORKFLOW_STEPS = ["Input", "Outline review", "Chapter review", "Complete"];
  const stepMap = { new: 0, outline_review: 1, chapter_review: 2, complete: 3 };

  const handleCreated = (data) => {
    setBookData(data);
    setView("outline_review");
  };

  const handleOutlineDone = (data) => {
    if (data.chapters) {
      setBookData(prev => ({ ...prev, ...data }));
      setView("chapter_review");
    } else {
      setBookData(prev => ({ ...prev, book: data.book ?? prev.book, outline: data.outline ?? prev.outline }));
      setView("outline_review");
    }
  };

  const handleChaptersDone = (data) => {
    setBookData(data);
    if (data.book?.status === "complete") setView("complete");
  };

  const loadBook = async (id) => {
    try {
      const res = await axios.get(`${API}/book/${id}`);
      const d = res.data;
      setBookData(d);
      const s = d.book?.status;
      if (s === "complete") setView("complete");
      else if (s === "waiting_final_review" || s === "writing") setView("chapter_review");
      else if (s === "waiting_outline_review") setView("outline_review");
      else setView("new");
      setShowList(false);
    } catch {
      alert("Could not load book");
    }
  };

  return (
    <div style={{ minHeight: "100vh", background: "#f9fafb", fontFamily: "system-ui, -apple-system, sans-serif" }}>
      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes fadeSlideIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes shimmer { 0%,100% { opacity: 0.5; } 50% { opacity: 1; } }
      `}</style>

      <div style={{
        background: "#ffffff", borderBottom: "0.5px solid #e5e7eb",
        padding: "0 2rem",
        display: "flex", alignItems: "center", justifyContent: "space-between",
        height: "56px",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <div style={{ width: "8px", height: "8px", borderRadius: "50%", background: PURPLE_400, animation: "shimmer 2s ease infinite" }} />
          <span style={{ fontSize: "15px", fontWeight: "500" }}>AI Book Generator</span>
        </div>
        <div style={{ display: "flex", gap: "8px" }}>
          <Btn variant="ghost" size="sm" onClick={() => { setView("new"); setBookData(null); }}>
            + New book
          </Btn>
          <Btn variant="ghost" size="sm" onClick={() => { setShowList(l => !l); if (!showList) fetchBooks(); }}>
            {showList ? "Hide" : "My books"}
          </Btn>
        </div>
      </div>

      <div style={{ maxWidth: "860px", margin: "0 auto", padding: "2rem 1.5rem" }}>

        {showList && (
          <FadeIn style={{ marginBottom: "2rem" }}>
            <Card>
              <CardHeader title="My books" accent="purple" />
              <div style={{ padding: "0.5rem 0" }}>
                {books.length === 0 && (
                  <p style={{ padding: "1rem 2rem", color: "#9ca3af", fontSize: "14px" }}>No books yet.</p>
                )}
                {books.map(b => (
                  <div key={b.id} onClick={() => loadBook(b.id)} style={{
                    padding: "0.875rem 2rem", cursor: "pointer",
                    borderBottom: "0.5px solid #f3f4f6",
                    display: "flex", alignItems: "center", justifyContent: "space-between",
                    transition: "background 0.15s",
                  }}
                    onMouseEnter={e => e.currentTarget.style.background = "#f9fafb"}
                    onMouseLeave={e => e.currentTarget.style.background = "transparent"}
                  >
                    <div>
                      <p style={{ margin: 0, fontSize: "14px", fontWeight: "500" }}>{b.title}</p>
                      <p style={{ margin: "2px 0 0", fontSize: "12px", color: "#9ca3af" }}>
                        {new Date(b.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                      </p>
                    </div>
                    <StatusBadge status={b.status} />
                  </div>
                ))}
              </div>
            </Card>
          </FadeIn>
        )}

        {view !== "new" && (
          <div style={{ marginBottom: "2rem" }}>
            <ProgressBar steps={WORKFLOW_STEPS} current={stepMap[view] ?? 0} />
          </div>
        )}

        {view === "new"            && <NewBookView onCreated={handleCreated} />}
        {view === "outline_review" && bookData && <OutlineReviewView bookData={bookData} onDone={handleOutlineDone} />}
        {view === "chapter_review" && bookData && <ChapterReviewView bookData={bookData} onDone={handleChaptersDone} />}
        {view === "complete"       && bookData && <CompleteView bookData={bookData} />}
      </div>
    </div>
  );
}