import type { Metadata } from "next";
import { JournalArchive } from "@/components/JournalArchive";
import { getAllJournalPosts, getPrimaryJournalPath } from "@/lib/journalPosts";

export const metadata: Metadata = {
  alternates: { canonical: "/journal/" },
  title: "The Bloom Journal",
  description:
    "Browse Bloom Whispers stories, flower meanings, folklore, podcast notes, and practical floral guides.",
};

export default function JournalPage() {
  const journal = getAllJournalPosts();
  const posts = journal.map(post => ({
    slug: post.slug,
    title: post.title,
    href: getPrimaryJournalPath(post),
    date: post.date,
    category: post.categoryId,
    label: post.category,
    excerpt: post.description,
    image: post.heroImage,
  }));
  return <JournalArchive posts={posts} pageSize={journal.some(post => post.interiors) ? 8 : 5} />;
}
