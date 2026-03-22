"use client";

import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import type { Question, SortMode } from "@/lib/types";
import QuestionTile from "./QuestionTile";

const SORT_OPTIONS: { value: SortMode; label: string }[] = [
  { value: "most_upvoted", label: "Most Upvoted" },
  { value: "newest", label: "Newest" },
  { value: "oldest", label: "Oldest" },
];

interface Props {
  initialQuestions: Question[];
}

export default function QuestionFeed({ initialQuestions }: Props) {
  const [questions, setQuestions] = useState<Question[]>(initialQuestions);
  const [sortMode, setSortMode] = useState<SortMode>("most_upvoted");
  const [newIds, setNewIds] = useState<Set<string>>(new Set());

  const fetchQuestions = useCallback(async () => {
    const { data } = await supabase
      .from("questions")
      .select("*")
      .order("created_at", { ascending: false });
    if (data) setQuestions(data);
  }, []);

  useEffect(() => {
    // Subscribe to Realtime changes on the questions table
    const channel = supabase
      .channel("questions-realtime")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "questions" },
        (payload) => {
          const newQ = payload.new as Question;
          setQuestions((prev) => {
            // Avoid duplicates
            if (prev.some((q) => q.id === newQ.id)) return prev;
            return [newQ, ...prev];
          });
          setNewIds((prev) => new Set([...prev, newQ.id]));
          // Remove "new" badge after 30 seconds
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
            prev.map((q) => (q.id === updated.id ? { ...q, vote_count: updated.vote_count } : q))
          );
        }
      )
      .subscribe((status) => {
        // Re-fetch on reconnect to catch anything missed
        if (status === "SUBSCRIBED") {
          fetchQuestions();
        }
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchQuestions]);

  // Sort questions
  const sorted = [...questions].sort((a, b) => {
    switch (sortMode) {
      case "most_upvoted":
        // Higher votes first, then newest as tiebreaker
        if (b.vote_count !== a.vote_count) return b.vote_count - a.vote_count;
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      case "newest":
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      case "oldest":
        return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
    }
  });

  return (
    <div>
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
    </div>
  );
}
