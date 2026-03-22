import { createClient } from "@supabase/supabase-js";
import type { Question } from "@/lib/types";
import QuestionForm from "@/components/QuestionForm";
import QuestionFeed from "@/components/QuestionFeed";

export const dynamic = "force-dynamic";

async function getQuestions(): Promise<Question[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key || !url.startsWith("http")) return [];

  try {
    const supabase = createClient(url, key);
    const { data } = await supabase
      .from("questions")
      .select("*")
      .order("created_at", { ascending: false });

    return (data as Question[]) ?? [];
  } catch {
    return [];
  }
}

export default async function Home() {
  const questions = await getQuestions();

  return (
    <>
      {/* Top bar */}
      <header className="sticky top-0 z-10 bg-teal-700 text-white px-6 py-4 flex items-center justify-between">
        <h1 className="font-serif text-xl">Ask The Cohort</h1>
        <span className="bg-white/20 px-2 py-0.5 rounded-full text-xs font-medium">
          {questions.length} question{questions.length !== 1 ? "s" : ""}
        </span>
      </header>

      {/* Main content */}
      <main className="flex-1 w-full max-w-[720px] mx-auto px-4 sm:px-6 py-8">
        <QuestionForm />
        <QuestionFeed initialQuestions={questions} />
      </main>

      {/* Footer */}
      <footer className="text-center py-8 text-xs text-stone-400">
        Ask The Cohort &middot; Built for collective curiosity
      </footer>
    </>
  );
}
