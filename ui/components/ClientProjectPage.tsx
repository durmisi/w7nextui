"use client";

import { useQuery } from "@apollo/client";
import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { GET_PROJECT_BY_SLUG } from "@/lib/graphql/queries";
import { mapProject } from "@/lib/mappers/cms";

interface ClientProjectPageProps {
  slug: string;
}

export function ClientProjectPage({ slug }: ClientProjectPageProps) {
  const { data, loading, error } = useQuery(GET_PROJECT_BY_SLUG, {
    variables: { slug },
    fetchPolicy: "network-only",
  });

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-64 text-gray-600 gap-3">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-cyan-400"></div>
        <p className="text-sm">Loading project...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-64 border border-dashed border-red-800 rounded-xl text-red-400 gap-3">
        <span className="text-4xl">⚠️</span>
        <p className="text-sm">
          Failed to load project. Please check the backend service.
        </p>
      </div>
    );
  }

  const project = data ? mapProject(data) : null;
  if (!project) return notFound();

  return (
    <>
      {/* ── Hero ── */}
      <section className="relative w-full h-64 sm:h-80 md:h-96 bg-gray-900">
        {project.featuredImage ? (
          <Image
            src={project.featuredImage.sourceUrl}
            alt={project.featuredImage.altText || project.title}
            fill
            priority
            sizes="100vw"
            className="object-cover opacity-60"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-gray-900 via-gray-950 to-cyan-950" />
        )}

        {/* Overlay gradient */}
        <div className="absolute inset-0 bg-gradient-to-t from-gray-950 via-gray-950/60 to-transparent" />

        {/* Back link */}
        <div className="relative z-10 max-w-4xl mx-auto px-4 pt-6">
          <Link
            href="/"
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
            All Projects
          </Link>
        </div>

        {/* Title overlay */}
        <div className="absolute bottom-0 left-0 right-0 z-10 max-w-4xl mx-auto px-4 pb-8">
          <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-50 leading-tight">
            {project.title}
          </h1>
          {project.excerpt && (
            <p className="mt-1.5 text-lg text-gray-400">
              {project.excerpt.replace(/<[^>]*>/g, "")}
            </p>
          )}
        </div>
      </section>

      {/* ── Content ── */}
      <div className="max-w-4xl mx-auto px-4 py-12">
        {/* WordPress content */}
        {project.content && (
          <article
            dangerouslySetInnerHTML={{ __html: project.content }}
            className="prose prose-invert max-w-none
                       prose-headings:text-gray-100 prose-p:text-gray-300
                       prose-a:text-cyan-400 prose-a:no-underline hover:prose-a:underline
                       prose-strong:text-gray-100 prose-code:text-cyan-300
                       prose-pre:bg-gray-900 prose-pre:border prose-pre:border-gray-800
                       prose-img:rounded-lg prose-img:border prose-img:border-gray-800"
          />
        )}
      </div>
    </>
  );
}
