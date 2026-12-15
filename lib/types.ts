// Shared domain types for the Lello app.

export type Tab = 'library' | 'home' | 'history';

export interface Book {
  id: string;
  user_id: string;
  title: string;
  author: string;
  cover_url: string | null;
  isbn?: string | null;
  occasion?: string | null;
  purchased_at?: string | null;
  purchased_by?: string | null;
  ownership_status: 'owned' | 'borrowed';
  in_wishlist: boolean;
  rating: number;
  memo: string | null;
  shelves?: string[];
  due_date?: string | null;   // library due date (meaningful only when borrowed)
  created_at?: string;
}

export interface ReadingLog {
  id: string;
  user_id: string;
  book_title: string;
  book_author: string;
  reader_name: string;
  timestamp: string | null; // null while a chapter book is in progress
  count?: number;
  notes?: string;
  started_at?: string | null; // set for chapter books (start date)
  photo_url?: string | null;  // Reading Memories: attached photo
  quote?: string | null;      // Reading Memories: memorable quote
  read_mode?: string;         // who-read-to-whom: to_child | together | by_child
}

export interface DisplayItem {
  id: string | number;
  title: string;
  author: string;
  cover?: string | null;
  cover_url?: string | null;
  reader?: string;
  timestamp?: string;
  count?: number;
  // UI Props
  ownershipStatus?: 'owned' | 'borrowed';
  inWishlist?: boolean;
  rating?: number;
  memo?: string;
  shelves?: string[];
  due_date?: string | null;
  dailyCount?: number;
}

// --- Read Then Watch (adaptations + parent-guided kid quizzes) ---

export type AdaptationMediaType = 'film' | 'tv' | 'short' | 'other';
export type AdaptationStatus = 'want' | 'watched' | 'skipped';

export interface Adaptation {
  id: string;
  user_id: string;
  household_id?: string | null;
  book_title: string;
  book_author?: string | null;
  library_id?: string | null;
  title: string;
  media_type: AdaptationMediaType;
  release_year?: number | null;
  platform?: string | null;
  status: AdaptationStatus;
  watched_at?: string | null;
  rating: number;
  notes?: string | null;
  created_at?: string;
}

export interface QuizQuestion {
  prompt: string;
  choices?: string[];
  answer?: string;
}

export interface Quiz {
  id: string;
  user_id: string;
  household_id?: string | null;
  book_title: string;
  adaptation_id?: string | null;
  reading_log_id?: string | null;
  reader_name?: string | null;
  questions: QuizQuestion[];
  created_at?: string;
}

export interface QuizAnswerEntry {
  prompt: string;
  response: string;
}

export interface QuizAttempt {
  id: string;
  user_id: string;
  household_id?: string | null;
  quiz_id: string;
  reader_name: string;
  answers: QuizAnswerEntry[];
  score?: number | null;
  total?: number | null;
  completed_at?: string;
}
