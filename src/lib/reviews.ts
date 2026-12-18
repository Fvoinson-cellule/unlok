import { supabase } from "@/integrations/supabase/client";

export type Review = { id: string; name: string; role: string | null; rating: number; message: string; topic: string };

/** Avis approuvés des sujets demandés, du plus récent au plus ancien. */
export async function fetchApprovedReviews(topics: string[]): Promise<Review[]> {
  const { data } = await supabase.from("reviews").select("id,name,role,rating,message,topic").eq("approved", true).in("topic", topics)
    .order("created_at", { ascending: false }).limit(12);
  return data ?? [];
}

export const BOOK_REVIEW_TOPICS = ["ramp", "tir"];

/** Étiquette du book réellement concerné par l'avis. */
export function bookReviewLabel(topic: string): string {
  return topic === "ramp" ? "Book RAMP" : "Book Tir";
}
