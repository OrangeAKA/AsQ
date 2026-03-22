import { createClient } from "@supabase/supabase-js";
import type { Question } from "@/lib/types";
import HomeClient from "@/components/HomeClient";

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

  return <HomeClient initialQuestions={questions} />;
}
