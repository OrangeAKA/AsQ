"use client";

import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import type { Question } from "@/lib/types";
import QuestionForm from "./QuestionForm";
import HorizontalScroll from "./HorizontalScroll";

interface Props {
  initialQuestions: Question[];
}

export default function HomeClient({ initialQuestions }: Props) {
  const [questions, setQuestions] = useState<Question[]>(initialQuestions);
  const [formOpen, setFormOpen] = useState(false);

  const fetchQuestions = useCallback(async () => {
    const { data } = await supabase
      .from("questions")
      .select("*")
      .order("created_at", { ascending: false });
    if (data) setQuestions(data);
  }, []);

  useEffect(() => {
    const channel = supabase
      .channel("home-realtime")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "questions" },
        (payload) => {
          const newQ = payload.new as Question;
          setQuestions((prev) => {
            if (prev.some((q) => q.id === newQ.id)) return prev;
            return [newQ, ...prev];
          });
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

  // Split questions into top voted and newest
  const topQuestions = [...questions]
    .filter((q) => q.vote_count > 0)
    .sort((a, b) => b.vote_count - a.vote_count)
    .slice(0, 10);

  const newQuestions = [...questions]
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 10);

  const hasQuestions = questions.length > 0;
  const hasVotedQuestions = topQuestions.length > 0;

  return (
    <>
      {/* Header */}
      <header className="sticky top-0 z-10 bg-teal-700 text-white px-6 py-4 flex items-center justify-between">
        <h1 className="font-serif text-xl">Ask The Cohort</h1>
        <span className="bg-white/20 px-2 py-0.5 rounded-full text-xs font-medium">
          {questions.length} question{questions.length !== 1 ? "s" : ""}
        </span>
      </header>

      {/* Hero */}
      <section className="bg-stone-50 border-b border-stone-200 px-4 sm:px-6 py-12 sm:py-16 text-center">
        <div className="max-w-[720px] mx-auto">
          <h2 className="font-serif text-3xl sm:text-[2.5rem] leading-tight text-stone-900 mb-3">
            What&apos;s on the cohort&apos;s mind?
          </h2>
          <p className="text-stone-500 text-base sm:text-lg mb-6 max-w-md mx-auto">
            {hasQuestions
              ? "Upvote what resonates. Ask what's missing."
              : "Be the first to ask something the cohort should discuss."}
          </p>
          <button
            onClick={() => setFormOpen(!formOpen)}
            aria-expanded={formOpen}
            className="inline-flex items-center gap-2 px-6 py-3 text-base font-medium text-white
              bg-teal-700 rounded-lg hover:bg-teal-800 transition-colors duration-[180ms]
              sm:w-auto w-full justify-center cursor-pointer"
          >
            {formOpen ? "Close" : "Ask a Question"}
          </button>
        </div>

        {/* Slide-down form */}
        <div
          className={`overflow-hidden transition-all duration-300 ease-out
            ${formOpen ? "max-h-[500px] opacity-100 mt-8" : "max-h-0 opacity-0 mt-0"}`}
          aria-hidden={!formOpen}
        >
          <div className="max-w-[720px] mx-auto">
            <QuestionForm onSuccess={() => setFormOpen(false)} />
          </div>
        </div>
      </section>

      {/* Content sections */}
      <main className="flex-1 w-full max-w-[960px] mx-auto py-8 sm:py-10">
        {/* Top Questions */}
        {hasVotedQuestions && (
          <HorizontalScroll
            title="Top Questions"
            questions={topQuestions}
            seeAllHref="/questions?sort=top"
          />
        )}

        {/* New Questions */}
        {hasQuestions && (
          <HorizontalScroll
            title="New Questions"
            questions={newQuestions}
            seeAllHref="/questions?sort=newest"
          />
        )}

        {/* Empty state when no questions at all */}
        {!hasQuestions && (
          <div className="text-center py-16 px-4">
            <p className="font-serif text-xl text-stone-400 mb-2">
              No questions yet
            </p>
            <p className="text-sm text-stone-400">
              Hit &ldquo;Ask a Question&rdquo; above to get the conversation started.
            </p>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="text-center py-8 text-xs text-stone-400">
        Ask The Cohort &middot; Built for collective curiosity
      </footer>
    </>
  );
}
