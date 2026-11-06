// Students' reviews shown on the home page: the "What my students say" section and, in Vilma's chat, a
// review from a student who learns for the same reason as the visitor. Only real reviews, from students
// who agreed to be quoted (first name + initial). Each text stays in the language the student wrote it in.
// While this list is empty, the section and the chat quote don't appear.

export type ReviewReason = "family" | "travel" | "live" | "curious" | "kids";

export interface Review {
  name: string; // e.g. "Sarah M."
  reason: ReviewReason;
  lang: "en" | "fr" | "it" | "mk"; // the language the review is written in
  text: string;
}

export const REVIEWS: Review[] = [];

// Vilma's Preply profile, shown as a line under the booking buttons (no link: the profile shows other tutors).
// Vilma gives the new numbers once a month, read from her Preply profile (https://preply.com/en/tutor/5020918).
// Never read that page with a script: Preply's terms forbid automated access, and Vilma's account depends on it.
export const PREPLY = { rating: "5/5", reviews: 10, lessons: 449 };
