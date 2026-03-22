export interface Question {
  id: string;
  author_name: string;
  title: string;
  body: string;
  vote_count: number;
  created_at: string;
}

export interface Vote {
  id: string;
  question_id: string;
  voter_name: string;
  created_at: string;
}

export type SortMode = "most_upvoted" | "newest" | "oldest";
