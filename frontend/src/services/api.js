class APIService {
  constructor() {
    this.API_ROOT = import.meta.env.VITE_API_ROOT ?? "http://localhost:8000";
    this.API_BASE = `${this.API_ROOT}/api/documents`;
  }

  async uploadDocument(file) {
    const form = new FormData();
    form.append("file", file);

    const res = await fetch(`${this.API_BASE}/upload`, {
      method: "POST",
      body: form,
    });
    if (!res.ok) {
      const txt = await res.text().catch(() => "");
      throw new Error(`Upload failed (${res.status}): ${txt || "unknown error"}`);
    }
    const data = await res.json().catch(() => ({}));

    //backend returns: { documentId, filename }
    const documentId =
      data.documentId ?? data.id ?? data.file_id ?? data.fileId ?? data.uuid;
    if (documentId == null) {
      throw new Error("Upload succeeded but response had no documentId");
    }
    return { documentId, filename: data.filename, raw: data };
  }

  async processDocument(documentId) {
    if (documentId == null) throw new Error("processDocument called without documentId");
    const id = encodeURIComponent(String(documentId));
    const res = await fetch(`${this.API_BASE}/process/${id}`, { method: "POST" });
    if (!res.ok) {
      const txt = await res.text().catch(() => "");
      throw new Error(`Process failed (${res.status}): ${txt || "unknown error"}`);
    }
    try { return await res.json(); } catch { return {}; }
  }

  async getProcessingStatus(documentId) {
    const id = encodeURIComponent(String(documentId));
    const res = await fetch(`${this.API_BASE}/status/${id}`);
    if (!res.ok) throw new Error(`Status failed (${res.status})`);
    return res.json(); // { status: "processing" | "completed" }
  }

  //results endpoints
  async getSummary(documentId) {
    const id = encodeURIComponent(String(documentId));
    const res = await fetch(`${this.API_ROOT}/get-summary/${id}`);
    if (!res.ok) throw new Error(`Failed to fetch summary (${res.status})`);
    const data = await res.json();
    return typeof data === "string"
      ? data
      : (data.summary ?? data.data?.summary ?? data.result ?? "");
  }

  
  async getQuiz(documentId) {
    const id = encodeURIComponent(String(documentId));
    const res = await fetch(`${this.API_BASE}/quiz/${id}`);
    if (!res.ok) throw new Error(`Failed to fetch quiz (${res.status})`);
    const data = await res.json();

    const raw = data?.quiz ?? data?.questions ?? [];
    const letters = ["A","B","C","D","E","F","G","H"];
    const questions = raw.map((q, idx) => {
      const prompt = q.question ?? q.prompt ?? "";
      const arr = q.options ?? q.choices ?? [];
      const options = {};
      arr.forEach((text, i) => { if (i < letters.length) options[letters[i]] = String(text); });

      let correct_letter = null;
      if (typeof q.correct === "string" && /^[A-H]$/i.test(q.correct.trim())) {
        correct_letter = q.correct.trim().toUpperCase();
      } else if (typeof q.answer === "number") {
        correct_letter = letters[q.answer] ?? null;
      } else if (typeof q.answer === "string") {
        const s = q.answer.trim();
        const m = /^[A-H]$/i.exec(s);
        if (m) correct_letter = m[0].toUpperCase();
        if (!correct_letter && arr.length) {
          const exact = arr.findIndex(c => String(c).trim() === s);
          if (exact >= 0) correct_letter = letters[exact] ?? null;
        }
      } else if (typeof q.correct === "string" && arr.length) {
        const exact = arr.findIndex(c => String(c).trim() === q.correct.trim());
        if (exact >= 0) correct_letter = letters[exact] ?? null;
      }

      return {
        id: q.id ?? idx,
        question_text: prompt,
        options,
        correct_answer: correct_letter
      };
    });
    return { questions };
  }

async getFlashcards(documentId) {
    const id = encodeURIComponent(String(documentId));
    const res = await fetch(`${this.API_BASE}/flashcards/${id}`);
    if (!res.ok) throw new Error(`Failed to fetch flashcards (${res.status})`);
    const data = await res.json();

    const items = Array.isArray(data) ? data : (data.flashcards ?? data.cards ?? []);
    const cards = items.map((c, idx) => ({
    id: c.id ?? idx,
    front_text: c.front ?? c.frontText ?? c.question ?? c.q ?? "",
    back_text:  c.back  ?? c.backText  ?? c.answer   ?? c.a ?? "",
    difficulty: c.difficulty ?? "medium",
    category:   c.category ?? ""
    }));
    return { cards };
  }


  //history
  async getUploadedFiles() {
    const res = await fetch(`${this.API_ROOT}/uploaded-files`);
    if (!res.ok) throw new Error("Failed to fetch uploaded files");
    return res.json();
  }
}

export default new APIService();
