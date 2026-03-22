"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import type { Question } from "@/lib/types";

const VOTED_KEY = "atc_voted_questions";

function getVotedIds(): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = localStorage.getItem(VOTED_KEY);
    return raw ? new Set(JSON.parse(raw)) : new Set();
  } catch {
    return new Set();
  }
}

function saveVotedId(id: string) {
  const voted = getVotedIds();
  voted.add(id);
  localStorage.setItem(VOTED_KEY, JSON.stringify([...voted]));
}

interface Props {
  question: Question;
  isNew?: boolean;
}

export default function QuestionTile({ question, isNew }: Props) {
  const [expanded, setExpanded] = useState(false);
  const [voted, setVoted] = useState(() => getVotedIds().has(question.id));
  const [localCount, setLocalCount] = useState(question.vote_count);
  const [animating, setAnimating] = useState(false);
  const [error, setError] = useState(false);

  // Sync vote_count from parent when it changes via Realtime
  if (question.vote_count !== localCount && !animating) {
    setLocalCount(question.vote_count);
  }

  async function handleVote(e: React.MouseEvent) {
    e.stopPropagation();
    if (voted) return;

    // Optimistic update
    setVoted(true);
    setLocalCount((c) => c + 1);
    setAnimating(true);
    setTimeout(() => setAnimating(false), 200);

    const { error: insertError } = await supabase.from("votes").insert({
      question_id: question.id,
      voter_name: "anonymous", // Pre-auth: no user identity
    });

    if (insertError) {
      // Revert
      setVoted(false);
      setLocalCount((c) => c - 1);
      setError(true);
      setTimeout(() => setError(false), 3000);
      return;
    }

    saveVotedId(question.id);
  }

  const timeAgo = getTimeAgo(question.created_at);

  return (
    <div
      onClick={() => setExpanded(!expanded)}
      className="bg-white border border-stone-200 rounded-lg p-6 mb-4 flex gap-6
        cursor-pointer transition-all duration-[180ms]
        hover:shadow-md hover:border-stone-300"
    >
      {/* Vote column */}
      <div className="flex flex-col items-center gap-0.5 min-w-[48px]">
        <button
          onClick={handleVote}
          disabled={voted}
          title={voted ? "You voted" : "Upvote"}
          className={`w-10 h-10 rounded-lg border flex items-center justify-center text-lg
            transition-all duration-[180ms] cursor-pointer
            ${voted
              ? "border-amber-500 bg-amber-500 text-stone-900"
              : "border-stone-200 bg-stone-50 text-stone-400 hover:border-amber-500 hover:text-amber-500 hover:bg-amber-50"
            }
            disabled:cursor-default`}
        >
          &#9650;
        </button>
        <span
          className={`text-[0.9375rem] font-semibold tabular-nums transition-transform duration-[180ms]
            ${animating ? "scale-130" : "scale-100"}`}
        >
          {localCount}
        </span>
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <h3 className="font-serif text-lg leading-snug text-stone-900">
          {question.title}
        </h3>

        {expanded && question.body !== question.title && (
          <p className="text-sm text-stone-600 leading-relaxed mt-2 mb-2">
            {question.body}
          </p>
        )}

        <div className="text-xs text-stone-400 mt-1">
          Asked by{" "}
          <span className="font-medium text-teal-700">
            {question.author_name}
          </span>
          {" "}&middot; {timeAgo}
          {isNew && (
            <span className="ml-2 inline-block text-[0.625rem] font-semibold uppercase tracking-wide bg-emerald-50 text-emerald-600 px-1.5 py-px rounded-full">
              New
            </span>
          )}
        </div>

        {error && (
          <p className="text-xs text-red-600 mt-2">
            Vote failed. Please try again.
          </p>
        )}
      </div>
    </div>
  );
}

function getTimeAgo(dateStr: string): string {
  const now = Date.now();
  const then = new Date(dateStr).getTime();
  const diffMs = now - then;
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min${mins === 1 ? "" : "s"} ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  const days = Math.floor(hours / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
}
