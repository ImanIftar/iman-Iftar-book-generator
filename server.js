import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { supabase } from "./supabaseClient.js";
import {
  generateOutline,
  regenerateOutline,
  generateChapterWithSummary,
  regenerateChapter,
} from "./services/ai.js";

dotenv.config();

const app  = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

function parseChapterTitles(outline) {
  const chapterLines = outline
    .split("\n")
    .map(l => l.trim())
    .filter(l => /chapter\s+\d+/i.test(l));

  const totalChapters = chapterLines.length || 8;

  return Array.from({ length: totalChapters }, (_, i) => {
    const chapterNo  = i + 1;
    const titleMatch = chapterLines[i]?.match(/chapter\s+\d+[:\-\*]+\s*(.+)/i);
    const chTitle    = titleMatch?.[1]?.replace(/\*+/g, "").trim() || `Chapter ${chapterNo}`;
    return { chapterNo, chTitle };
  });
}

async function runChapterGeneration(bookId, title, outline, chapterPlan) {
  let prevSummary = "None";

  for (const { chapterNo, chTitle } of chapterPlan) {
    try {
      console.log(`Writing chapter ${chapterNo}/${chapterPlan.length}...`);

      const { content, summary } = await generateChapterWithSummary(
        title, outline, prevSummary, chapterNo
      );
      prevSummary = summary;

      const { error } = await supabase.from("chapters").insert({
        book_id:        bookId,
        chapter_number: chapterNo,
        title:          chTitle,
        content,
        status:         "pending_review",
        editor_notes:   "",
      });
      if (error) throw error;

      console.log(`Chapter ${chapterNo} done ✅`);
    } catch (e) {
      console.error(`🔥 Chapter ${chapterNo} failed:`, e.message);

      await supabase.from("chapters").insert({
        book_id:        bookId,
        chapter_number: chapterNo,
        title:          chTitle,
        content:        `⚠️ Generation failed for this chapter: ${e.message}\n\nUse "Regenerate" below to try again.`,
        status:         "error",
        editor_notes:   "",
      });
    }

    await supabase.from("books").update({ chapters_written: chapterNo }).eq("id", bookId);
  }

  await supabase.from("books").update({ status: "waiting_final_review" }).eq("id", bookId);
  console.log("✅ Full book complete!");
}

app.post("/generate-book", async (req, res) => {
  console.log("🔥 HIT /generate-book");
  const { title, notes } = req.body;
  if (!title?.trim()) return res.status(400).json({ error: "title is required" });

  const { data: book, error: insertErr } = await supabase
    .from("books")
    .insert({ title: title.trim(), notes: notes || "", status: "outline_pending" })
    .select()
    .single();

  if (insertErr) {
    console.error("🔥 FATAL ERROR creating book:", insertErr);
    return res.status(500).json({ error: insertErr.message });
  }

  try {
    console.log("STEP: Generating outline...");
    const outline = await generateOutline(title, notes || "");
    console.log("OUTLINE DONE");

    const { data: updated, error } = await supabase
      .from("books")
      .update({ outline, status: "waiting_outline_review" })
      .eq("id", book.id)
      .select()
      .single();
    if (error) throw error;

    res.json({ book: updated, outline });
  } catch (e) {
    console.error("🔥 FATAL ERROR:", e);
    await supabase.from("books").update({ status: "error" }).eq("id", book.id);
    res.status(500).json({ error: e.message });
  }
});

app.post("/review-outline", async (req, res) => {
  const { book_id, action, editor_notes } = req.body;

  const { data: book, error: bookErr } = await supabase
    .from("books").select("*").eq("id", book_id).single();
  if (bookErr || !book) return res.status(404).json({ error: "Book not found" });

  const outline = book.outline || "";

  try {
    if (action === "regenerate") {
      if (!editor_notes?.trim())
        return res.status(400).json({ error: "editor_notes is required for regenerate" });

      const newOutline = await regenerateOutline(book.title, book.notes, outline, editor_notes);

      const { data: updated, error } = await supabase
        .from("books")
        .update({ outline: newOutline, status: "waiting_outline_review" })
        .eq("id", book_id)
        .select()
        .single();
      if (error) throw error;

      return res.json({ book: updated, outline: newOutline });
    }

    if (action === "approve") {
      const chapterPlan = parseChapterTitles(outline);

      const { data: updated, error } = await supabase
        .from("books")
        .update({ status: "writing", total_chapters: chapterPlan.length, chapters_written: 0 })
        .eq("id", book_id)
        .select()
        .single();
      if (error) throw error;

      res.json({ book: updated, outline, chapters: [] });

      runChapterGeneration(book_id, book.title, outline, chapterPlan).catch(async (e) => {
        console.error("🔥 FATAL ERROR in chapter generation:", e);
        await supabase.from("books").update({ status: "error" }).eq("id", book_id);
      });

      return;
    }

    res.status(400).json({ error: "action must be 'approve' or 'regenerate'" });
  } catch (e) {
    console.error("🔥 ERROR in /review-outline:", e);
    res.status(500).json({ error: e.message });
  }
});

app.post("/review-chapter", async (req, res) => {
  const { chapter_id, action, editor_notes } = req.body;

  const { data: chapter, error: chErr } = await supabase
    .from("chapters").select("*").eq("id", chapter_id).single();
  if (chErr || !chapter) return res.status(404).json({ error: "Chapter not found" });

  try {
    if (action === "approve") {
      const { data: updated, error } = await supabase
        .from("chapters")
        .update({ status: "approved", editor_notes: editor_notes || "" })
        .eq("id", chapter_id)
        .select()
        .single();
      if (error) throw error;

      return res.json({ chapter: updated });
    }

    if (action === "regenerate") {
      if (!editor_notes?.trim())
        return res.status(400).json({ error: "editor_notes is required for regenerate" });

      const { data: book, error: bookErr } = await supabase
        .from("books").select("title, outline").eq("id", chapter.book_id).single();
      if (bookErr) throw bookErr;

      await supabase.from("chapters").update({ status: "regenerating" }).eq("id", chapter_id);

      const newContent = await regenerateChapter(
        book.title, book.outline, chapter.content, chapter.chapter_number, editor_notes
      );

      const { data: updated, error } = await supabase
        .from("chapters")
        .update({ content: newContent, status: "pending_review", editor_notes })
        .eq("id", chapter_id)
        .select()
        .single();
      if (error) throw error;

      return res.json({ chapter: updated });
    }

    res.status(400).json({ error: "action must be 'approve' or 'regenerate'" });
  } catch (e) {
    console.error("🔥 ERROR in /review-chapter:", e);
    res.status(500).json({ error: e.message });
  }
});

app.post("/compile-book", async (req, res) => {
  const { book_id } = req.body;

  const { data: book, error: bookErr } = await supabase
    .from("books").select("*").eq("id", book_id).single();
  if (bookErr || !book) return res.status(404).json({ error: "Book not found" });

  const { data: chapterList, error: chErr } = await supabase
    .from("chapters")
    .select("*")
    .eq("book_id", book_id)
    .order("chapter_number", { ascending: true });
  if (chErr) return res.status(500).json({ error: chErr.message });

  const notApproved = chapterList.filter(c => c.status !== "approved");
  if (notApproved.length > 0)
    return res.status(400).json({ error: `${notApproved.length} chapter(s) not yet approved` });

  const { data: updated, error } = await supabase
    .from("books")
    .update({ status: "complete" })
    .eq("id", book_id)
    .select()
    .single();
  if (error) return res.status(500).json({ error: error.message });

  res.json({ book: updated, outline: book.outline || "", chapters: chapterList });
});

app.get("/book/:id", async (req, res) => {
  const { data: book, error: bookErr } = await supabase
    .from("books").select("*").eq("id", req.params.id).single();
  if (bookErr || !book) return res.status(404).json({ error: "Book not found" });

  const { data: chapterList, error: chErr } = await supabase
    .from("chapters")
    .select("*")
    .eq("book_id", req.params.id)
    .order("chapter_number", { ascending: true });
  if (chErr) return res.status(500).json({ error: chErr.message });

  res.json({ book, outline: book.outline || "", chapters: chapterList || [] });
});

app.get("/books", async (req, res) => {
  const { data, error } = await supabase
    .from("books")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));