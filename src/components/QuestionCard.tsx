"use client";

import { useState } from "react";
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
}

export default function QuestionCard({ question }: Props) {
  const [voted, setVoted] = useState(() => getVotedIds().has(question.id));
  const [localCount, setLocalCount] = useState(question.vote_count);
  const [animating, setAnimating] = useState(false);
  const [askingName, setAskingName] = useState(false);
  const [nameInput, setNameInput] = useState("");

  if (question.vote_count !== localCount && !animating) {
    setLocalCount(question.vote_count);
  }

  async function doVote(voterName: string) {
    setVoted(true);
    setLocalCount((c) => c + 1);
    setAnimating(true);
    setTimeout(() => setAnimating(false), 200);

    const { error } = await supabase.from("votes").insert({
      question_id: question.id,
      voter_name: voterName,
    });

    if (error) {
      setVoted(false);
      setLocalCount((c) => c - 1);
      return;
    }

    saveVotedId(question.id);
    saveUsername(voterName);
  }

  function handleVote(e: React.MouseEvent) {
    e.stopPropagation();
    if (voted) return;
    const savedName = getSavedUsername();
    if (savedName) {
      doVote(savedName);
    } else {
      setAskingName(true);
    }
  }

  function handleNameSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!nameInput.trim()) return;
    setAskingName(false);
    doVote(nameInput.trim());
    setNameInput("");
  }

  return (
    <div
      role="listitem"
      className="w-[280px] sm:w-[280px] flex-shrink-0 snap-start
        bg-white border border-stone-200 rounded-xl p-5
        shadow-sm hover:shadow-md hover:border-stone-300
        transition-all duration-[180ms] flex flex-col justify-between
        max-sm:w-[calc(100vw-80px)]"
    >
      {/* Title */}
      <h3 className="font-serif text-[1.1rem] leading-snug text-stone-900 mb-3 line-clamp-3">
        {question.title}
      </h3>

      {/* Meta */}
      <div className="text-xs text-stone-400 mb-3">
        Asked by{" "}
        <span className="font-medium text-teal-700">{question.author_name}</span>
      </div>

      {/* Vote row */}
      <div className="flex items-center gap-2">
        <button
          onClick={handleVote}
          disabled={voted}
          aria-label={`Upvote question: ${question.title}`}
          aria-pressed={voted}
          className={`h-9 px-3 rounded-lg border flex items-center gap-1.5 text-sm font-medium
            transition-all duration-[180ms] cursor-pointer
            ${voted
              ? "border-amber-500 bg-amber-500 text-stone-900"
              : "border-stone-200 bg-stone-50 text-stone-500 hover:border-amber-500 hover:text-amber-600 hover:bg-amber-50"
            }
            disabled:cursor-default`}
        >
          <span className="text-base">&#9650;</span>
          <span className={`tabular-nums transition-transform duration-[180ms] ${animating ? "scale-125" : "scale-100"}`}>
            {localCount}
          </span>
        </button>
      </div>

      {/* Inline name prompt */}
      {askingName && (
        <form onSubmit={handleNameSubmit} className="mt-3 flex gap-1.5">
          <input
            autoFocus
            type="text"
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
            placeholder="Your name"
            className="flex-1 px-2 py-1 text-xs border border-stone-200 rounded-md bg-white
              text-stone-900 placeholder:text-stone-400 outline-none
              focus:border-teal-700"
          />
          <button
            type="submit"
            className="px-2 py-1 text-xs font-medium text-white bg-amber-500 rounded-md"
          >
            Go
          </button>
        </form>
      )}
    </div>
  );
}
