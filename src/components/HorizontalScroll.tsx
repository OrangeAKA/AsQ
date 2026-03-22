"use client";

import Link from "next/link";
import type { Question } from "@/lib/types";
import QuestionCard from "./QuestionCard";

interface Props {
  title: string;
  questions: Question[];
  seeAllHref: string;
}

export default function HorizontalScroll({ title, questions, seeAllHref }: Props) {
  if (questions.length === 0) return null;

  return (
    <section className="mb-10">
      {/* Section header */}
      <div className="flex items-center justify-between mb-4 px-4 sm:px-0">
        <h2 className="font-serif text-2xl text-stone-900">{title}</h2>
        <Link
          href={seeAllHref}
          className="text-sm font-medium text-teal-700 hover:text-teal-800 transition-colors"
        >
          See All &rarr;
        </Link>
      </div>

      {/* Scroll container */}
      <div
        role="list"
        className="flex gap-4 overflow-x-auto snap-x snap-mandatory
          pb-4 px-4 sm:px-0
          scrollbar-hide"
        style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
      >
        {questions.map((q) => (
          <QuestionCard key={q.id} question={q} />
        ))}
      </div>
    </section>
  );
}
