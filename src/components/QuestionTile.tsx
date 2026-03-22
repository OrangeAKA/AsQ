"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { getSavedUsername, saveUsername } from "@/lib/username";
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
  const [voters, setVoters] = useState<string[]>([]);
  const [askingName, setAskingName] = useState(false);
  const [nameInput, setNameInput] = useState("");

  // Sync vote_count from parent when it changes via Realtime
  if (question.vote_count !== localCount && !animating) {
    setLocalCount(question.vote_count);
  }

  // Fetch voters for this question
  useEffect(() => {
    async function fetchVoters() {
      const { data } = await supabase
        .from("votes")
        .select("voter_name")
        .eq("question_id", question.id)
        .order("created_at", { ascending: true });
      if (data) {
        const names = data
          .map((v) => v.voter_name)
          .filter((n) => n && n !== "anonymous");
        setVoters(names);
      }
    }
    fetchVoters();
  }, [question.id, localCount]);

  async function doVote(voterName: string) {
    setVoted(true);
    setLocalCount((c) => c + 1);
    setAnimating(true);
    setTimeout(() => setAnimating(false), 200);

    const { error: insertError } = await supabase.from("votes").insert({
      question_id: question.id,
      voter_name: voterName,
    });

    if (insertError) {
      setVoted(false);
      setLocalCount((c) => c - 1);
      setError(true);
      setTimeout(() => setError(false), 3000);
      return;
    }

    saveVotedId(question.id);
    saveUsername(voterName);
    setVoters((prev) => [...prev, voterName]);
  }

  async function handleVote(e: React.MouseEvent) {
    e.stopPropagation();
    if (voted) return;

    const savedName = getSavedUsername();
    if (savedName) {
      doVote(savedName);
    } else {
      // Need to ask for name first
      setAskingName(true);
    }
  }

  function handleNameSubmit(e: React.FormEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (!nameInput.trim()) return;
    setAskingName(false);
    doVote(nameInput.trim());
    setNameInput("");
  }

  const timeAgo = getTimeAgo(question.created_at);

  // Format "Upvoted by" text
  function renderVoters() {
    if (voters.length === 0) return null;
    const unique = [...new Set(voters)];
    if (unique.length <= 2) {
      return unique.join(" and ");
    }
    return `${unique[0]}, ${unique[1]}, and ${unique.length - 2} other${unique.length - 2 === 1 ? "" : "s"}`;
  }

  const voterText = renderVoters();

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

        {/* Upvoted by */}
        {voterText && (
          <div className="text-xs text-stone-400 mt-1">
            Upvoted by{" "}
            <span className="text-stone-500">{voterText}</span>
          </div>
        )}

        {/* Inline name prompt for first-time voters */}
        {askingName && (
          <form
            onSubmit={handleNameSubmit}
            onClick={(e) => e.stopPropagation()}
            className="mt-3 flex gap-2 items-center"
          >
            <input
              autoFocus
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="Your name to upvote"
              className="px-3 py-1.5 text-sm border border-stone-200 rounded-lg bg-white
                text-stone-900 placeholder:text-stone-400 outline-none
                focus:border-teal-700 focus:ring-2 focus:ring-teal-700/10"
            />
            <button
              type="submit"
              className="px-3 py-1.5 text-sm font-medium text-white bg-amber-500 rounded-lg
                hover:bg-amber-600 transition-colors duration-[180ms]"
            >
              Upvote
            </button>
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); setAskingName(false); }}
              className="px-2 py-1.5 text-sm text-stone-400 hover:text-stone-600"
            >
              Cancel
            </button>
          </form>
        )}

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
