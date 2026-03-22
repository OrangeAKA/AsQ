"use client";

import { useState, useRef, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { getSavedUsername, saveUsername } from "@/lib/username";

const TITLE_MAX = 150;
const BODY_MAX = 2000;

interface FormProps {
  onSuccess?: () => void;
}

export default function QuestionForm({ onSuccess }: FormProps = {}) {
  const [name, setName] = useState("");
  const [body, setBody] = useState("");
  const [errors, setErrors] = useState<{ name?: string; body?: string }>({});
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const nameRef = useRef<HTMLInputElement>(null);

  // Pre-fill name from localStorage if saved
  useEffect(() => {
    const saved = getSavedUsername();
    if (saved) setName(saved);
  }, []);

  function validate(): boolean {
    const next: typeof errors = {};
    if (!name.trim()) next.name = "Name is required";
    if (!body.trim()) next.body = "Question is required";
    else if (body.length > BODY_MAX)
      next.body = `Question must be under ${BODY_MAX} characters`;
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  function generateTitle(text: string): string {
    const firstSentence = text.split(/[.?!\n]/)[0].trim();
    if (firstSentence.length <= TITLE_MAX) return firstSentence;
    return firstSentence.slice(0, TITLE_MAX - 3) + "...";
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    setToast(null);

    const title = generateTitle(body);

    const { error } = await supabase.from("questions").insert({
      author_name: name.trim(),
      title,
      body: body.trim(),
    });

    setLoading(false);

    if (error) {
      setToast({ type: "error", message: "Something went wrong. Please try again." });
      return;
    }

    setToast({ type: "success", message: "Your question has been posted!" });
    saveUsername(name.trim());
    setBody("");
    // Keep name for convenience (they'll likely post again)
    setTimeout(() => {
      setToast(null);
      onSuccess?.();
    }, 2000);
  }

  return (
    <form onSubmit={handleSubmit} className="bg-stone-50 border border-stone-200 rounded-xl p-6 mb-8">
      <h2 className="font-serif text-xl mb-4 text-stone-900">
        What&apos;s your question?
      </h2>

      {/* Name */}
      <div className="mb-4">
        <label htmlFor="name" className="block text-[0.8125rem] font-medium text-stone-600 mb-1">
          Your name
        </label>
        <input
          ref={nameRef}
          id="name"
          type="text"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
          }}
          placeholder="e.g., Priya Sharma"
          className={`w-full max-w-[240px] px-4 py-2 border rounded-lg text-[0.9375rem] text-stone-900 bg-white
            placeholder:text-stone-400 outline-none transition-colors duration-[180ms]
            focus:border-teal-700 focus:ring-2 focus:ring-teal-700/10
            ${errors.name ? "border-red-500" : "border-stone-200"}`}
        />
        {errors.name && (
          <p className="text-red-600 text-xs mt-1">{errors.name}</p>
        )}
      </div>

      {/* Body */}
      <div className="mb-4">
        <label htmlFor="body" className="block text-[0.8125rem] font-medium text-stone-600 mb-1">
          Your question
        </label>
        <textarea
          id="body"
          value={body}
          onChange={(e) => {
            setBody(e.target.value);
            if (errors.body) setErrors((prev) => ({ ...prev, body: undefined }));
          }}
          placeholder="What's on your mind? Ask anything the cohort should discuss..."
          rows={3}
          className={`w-full px-4 py-3 border rounded-lg text-[0.9375rem] text-stone-900 bg-white
            placeholder:text-stone-400 outline-none transition-colors duration-[180ms] resize-y leading-relaxed
            focus:border-teal-700 focus:ring-2 focus:ring-teal-700/10
            ${errors.body ? "border-red-500" : "border-stone-200"}`}
        />
        <div className="flex justify-between items-center mt-1">
          {errors.body ? (
            <p className="text-red-600 text-xs">{errors.body}</p>
          ) : (
            <span />
          )}
          <span className={`text-xs ${body.length > BODY_MAX ? "text-red-600" : "text-stone-400"}`}>
            {body.length}/{BODY_MAX}
          </span>
        </div>
      </div>

      {/* Actions */}
      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={() => { setBody(""); setErrors({}); }}
          className="px-4 py-1.5 text-[0.8125rem] font-medium text-stone-500 border border-stone-200
            rounded-lg hover:border-stone-300 hover:text-stone-700 transition-colors duration-[180ms]"
        >
          Clear
        </button>
        <button
          type="submit"
          disabled={loading}
          className="px-5 py-1.5 text-[0.8125rem] font-medium text-white bg-teal-700 rounded-lg
            hover:bg-teal-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-[180ms]"
        >
          {loading ? "Posting..." : "Submit Question"}
        </button>
      </div>

      {/* Toast */}
      {toast && (
        <div
          className={`mt-4 px-4 py-3 rounded-lg text-sm font-medium flex items-center gap-2
            ${toast.type === "success"
              ? "bg-emerald-50 text-emerald-800 border-l-[3px] border-emerald-600"
              : "bg-red-50 text-red-800 border-l-[3px] border-red-600"
            }`}
        >
          {toast.type === "success" ? "\u2713" : "\u2717"} {toast.message}
        </div>
      )}
    </form>
  );
}
