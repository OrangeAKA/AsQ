"use client";

import { useState, useEffect, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import type { Question, SortMode } from "@/lib/types";
import QuestionTile from "./QuestionTile";
import QuestionForm from "./QuestionForm";

const SORT_OPTIONS: { value: SortMode; label: string }[] = [
  { value: "most_upvoted", label: "Most Upvoted" },
  { value: "newest", label: "Newest" },
  { value: "oldest", label: "Oldest" },
];

function parseSortParam(param: string | null): SortMode {
  if (param === "top") return "most_upvoted";
  if (param === "newest") return "newest";
  if (param === "oldest") return "oldest";
  return "most_upvoted";
}

interface Props {
  initialQuestions: Question[];
}

export default function QuestionsClient({ initialQuestions }: Props) {
  const searchParams = useSearchParams();
  const [questions, setQuestions] = useState<Question[]>(initialQuestions);
  const [sortMode, setSortMode] = useState<SortMode>(
    parseSortParam(searchParams.get("sort"))
  );
  const [formOpen, setFormOpen] = useState(false);
  const [newIds, setNewIds] = useState<Set<string>>(new Set());

  const fetchQuestions = useCallback(async () => {
    const { data } = await supabase
      .from("questions")
      .select("*")
      .order("created_at", { ascending: false });
    if (data) setQuestions(data);
  }, []);

  useEffect(() => {
    const channel = supabase
      .channel("questions-page-realtime")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "questions" },
        (payload) => {
          const newQ = payload.new as Question;
          setQuestions((prev) => {
            if (prev.some((q) => q.id === newQ.id)) return prev;
            return [newQ, ...prev];
          });
          setNewIds((prev) => new Set([...prev, newQ.id]));
          setTimeout(() => {
            setNewIds((prev) => {
              const next = new Set(prev);
              next.delete(newQ.id);
              return next;
            });
          }, 30000);
        }
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "questions" },
        (payload) => {
          const updated = payload.new as Question;
          setQuestions((prev) =>
            prev.map((q) =>
              q.id === updated.id ? { ...q, vote_count: updated.vote_count } : q
            )
          );
        }
      )
      .subscribe((status) => {
        if (status === "SUBSCRIBED") fetchQuestions();
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchQuestions]);

  // Sort questions
  const sorted = [...questions].sort((a, b) => {
    switch (sortMode) {
      case "most_upvoted":
        if (b.vote_count !== a.vote_count) return b.vote_count - a.vote_count;
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      case "newest":
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      case "oldest":
        return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
    }
  });

  return (
    <>
      {/* Header */}
      <header className="sticky top-0 z-10 bg-teal-700 text-white px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link
            href="/"
            className="text-white/80 hover:text-white transition-colors text-sm"
          >
            &larr; Back
          </Link>
          <h1 className="font-serif text-xl">Ask The Cohort</h1>
        </div>
        <span className="bg-white/20 px-2 py-0.5 rounded-full text-xs font-medium">
          {questions.length} question{questions.length !== 1 ? "s" : ""}
        </span>
      </header>

      {/* Main */}
      <main className="flex-1 w-full max-w-[720px] mx-auto px-4 sm:px-6 py-8">
        {/* Title + Ask CTA */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="font-serif text-2xl text-stone-900">All Questions</h2>
          <button
            onClick={() => setFormOpen(!formOpen)}
            aria-expanded={formOpen}
            className="px-4 py-2 text-sm font-medium text-white bg-teal-700 rounded-lg
              hover:bg-teal-800 transition-colors duration-[180ms] cursor-pointer"
          >
            {formOpen ? "Close" : "Ask a Question"}
          </button>
        </div>

        {/* Slide-down form */}
        <div
          className={`overflow-hidden transition-all duration-300 ease-out
            ${formOpen ? "max-h-[500px] opacity-100 mb-6" : "max-h-0 opacity-0 mb-0"}`}
          aria-hidden={!formOpen}
        >
          <QuestionForm onSuccess={() => setFormOpen(false)} />
        </div>

        {/* Sort tabs */}
        <div className="flex gap-1 mb-6 border-b border-stone-200 pb-2">
          {SORT_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              onClick={() => setSortMode(opt.value)}
              className={`px-4 py-1 text-[0.8125rem] font-medium border-b-2 -mb-[3px] transition-colors duration-[180ms]
                ${sortMode === opt.value
                  ? "text-teal-700 border-teal-700"
                  : "text-stone-400 border-transparent hover:text-stone-600"
                }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {/* Question list */}
        {sorted.length === 0 ? (
          <div className="text-center py-16">
            <p className="font-serif text-xl text-stone-400 mb-2">
              No questions yet
            </p>
            <p className="text-sm text-stone-400">
              Be the first to ask something the cohort should discuss.
            </p>
          </div>
        ) : (
          sorted.map((q) => (
            <QuestionTile key={q.id} question={q} isNew={newIds.has(q.id)} />
          ))
        )}
      </main>

      {/* Footer */}
      <footer className="text-center py-8 text-xs text-stone-400">
        Ask The Cohort &middot; Built for collective curiosity
      </footer>
    </>
  );
}
