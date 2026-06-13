import Groq from "groq-sdk";
import dotenv from "dotenv";
dotenv.config();

const client = new Groq({ apiKey: process.env.GROQ_API_KEY });

const MODEL = "llama-3.3-70b-versatile";

const MAX_RETRY_WAIT_MS = 20_000;

async function callWithRetry(fn, maxRetries = 3) {
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      const is429 = err?.status === 429;
      if (!is429 || attempt === maxRetries - 1) throw err;

      const msg = err?.error?.error?.message || "";
      const minMatch = msg.match(/(\d+)m([\d.]+)s/);
      const secMatch = msg.match(/in ([\d.]+)s/);

      let waitMs = 5_000; 
      if (minMatch) waitMs = (parseInt(minMatch[1]) * 60 + parseFloat(minMatch[2])) * 1000;
      else if (secMatch) waitMs = parseFloat(secMatch[1]) * 1000;

      waitMs = Math.min(waitMs + 1000, MAX_RETRY_WAIT_MS);

      console.log(`⏳ Rate limited. Waiting ${Math.round(waitMs / 1000)}s before retry ${attempt + 1}/${maxRetries}...`);
      await new Promise(r => setTimeout(r, waitMs));
    }
  }
}

export async function generateOutline(title, notes) {
  return callWithRetry(async () => {
    const res = await client.chat.completions.create({
      model:      MODEL,
      max_tokens: 600,
      messages: [{
        role:    "user",
        content: `You are a book outline writer. Create exactly 8 chapter titles for this book.

Title: ${title}
Notes: ${notes || "General non-fiction"}

Reply in this EXACT format only, no markdown, no bold, no extra text:
Chapter 1: <title>
Chapter 2: <title>
Chapter 3: <title>
Chapter 4: <title>
Chapter 5: <title>
Chapter 6: <title>
Chapter 7: <title>
Chapter 8: <title>`,
      }],
    });
    return res.choices[0].message.content.trim();
  });
}

export async function regenerateOutline(title, notes, previousOutline, editorNotes) {
  return callWithRetry(async () => {
    const res = await client.chat.completions.create({
      model:      MODEL,
      max_tokens: 600,
      messages: [{
        role:    "user",
        content: `Revise this book outline based on editor feedback.

Title: ${title}
Editor feedback: ${editorNotes}

Previous outline:
${previousOutline}

Reply in this EXACT format only, no markdown, no bold, no extra text:
Chapter 1: <title>
Chapter 2: <title>
Chapter 3: <title>
Chapter 4: <title>
Chapter 5: <title>
Chapter 6: <title>
Chapter 7: <title>
Chapter 8: <title>`,
      }],
    });
    return res.choices[0].message.content.trim();
  });
}

export async function generateChapterWithSummary(title, outline, prevSummary, chapterNo) {
  return callWithRetry(async () => {
    const res = await client.chat.completions.create({
      model:      MODEL,
      max_tokens: 1700, 
      messages: [{
        role:    "user",
        content: `Write Chapter ${chapterNo} of "${title}".

Outline:
${outline}

Previous chapter summary: ${prevSummary}

Write 500-700 words. Be engaging and consistent. Start the chapter content directly, no preamble.

After the chapter content, on its own line, write exactly:
===SUMMARY===
followed by a 2-sentence summary of this chapter for continuity (used as context for the next chapter).`,
      }],
    });

    const raw = res.choices[0].message.content.trim();
    const splitIndex = raw.indexOf("===SUMMARY===");

    if (splitIndex === -1) {
      return { content: raw, summary: "Continue the story naturally from the previous chapter." };
    }

    const content = raw.slice(0, splitIndex).trim();
    const summary = raw.slice(splitIndex + "===SUMMARY===".length).trim();

    return {
      content,
      summary: summary || "Continue the story naturally from the previous chapter.",
    };
  });
}

export async function regenerateChapter(title, outline, currentContent, chapterNo, editorNotes) {
  return callWithRetry(async () => {
    const res = await client.chat.completions.create({
      model:      MODEL,
      max_tokens: 1500,
      messages: [{
        role:    "user",
        content: `Rewrite Chapter ${chapterNo} of "${title}" applying this feedback: ${editorNotes}

Outline:
${outline}

Current chapter (excerpt):
${currentContent.slice(0, 1000)}

Write 500-700 words. Start directly, no preamble.`,
      }],
    });
    return res.choices[0].message.content.trim();
  });
}