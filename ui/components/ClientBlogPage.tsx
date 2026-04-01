"use client";

import { useQuery } from "@apollo/client";
import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { GET_BLOG_POST_BY_SLUG } from "@/lib/graphql/queries";
import { mapBlogPost } from "@/lib/mappers/cms";

interface ClientBlogPageProps {
  slug: string;
}

export function ClientBlogPage({ slug }: ClientBlogPageProps) {
  const { data, loading, error } = useQuery(GET_BLOG_POST_BY_SLUG, {
    variables: { slug },
    fetchPolicy: "network-only",
  });

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-64 text-gray-600 gap-3">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-cyan-400"></div>
        <p className="text-sm">Loading blog post...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-64 border border-dashed border-red-800 rounded-xl text-red-400 gap-3">
        <span className="text-4xl">⚠️</span>
        <p className="text-sm">
          Failed to load blog post. Please check the backend service.
        </p>
      </div>
    );
  }

  const blogPost = data ? mapBlogPost(data) : null;
  if (!blogPost) return notFound();

  return (
    <article className="max-w-4xl mx-auto px-4 py-12">
      {/* Back link */}
      <div className="mb-8">
        <Link
          href="/blog"
          className="inline-flex items-center gap-1.5 text-sm text-gray-400 hover:text-cyan-400 transition-colors"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-4 w-4"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M10 19l-7-7m0 0l7-7m-7 7h18"
            />
          </svg>
          All Posts
        </Link>
      </div>

      {/* Hero */}
      <header className="mb-12">
        <h1 className="text-4xl font-bold text-gray-100 mb-4">
          {blogPost.title}
        </h1>
        <div className="flex items-center gap-4 text-sm text-gray-400 mb-6">
          <span>{blogPost.date}</span>
          {blogPost.author && <span>By {blogPost.author}</span>}
        </div>
        {blogPost.featuredImage && (
          <div className="relative aspect-video rounded-xl overflow-hidden mb-8">
            <Image
              src={blogPost.featuredImage.sourceUrl}
              alt={blogPost.featuredImage.altText || blogPost.title}
              fill
              priority
              sizes="100vw"
              className="object-cover"
            />
          </div>
        )}
      </header>

      {/* Content */}
      <div
        dangerouslySetInnerHTML={{ __html: blogPost.content }}
        className="prose prose-invert max-w-none
                   prose-headings:text-gray-100 prose-p:text-gray-300
                   prose-a:text-cyan-400 prose-a:no-underline hover:prose-a:underline
                   prose-strong:text-gray-100 prose-code:text-cyan-300
                   prose-pre:bg-gray-900 prose-pre:border prose-pre:border-gray-800
                   prose-img:rounded-lg prose-img:border prose-img:border-gray-800"
      />
    </article>
  );
}
