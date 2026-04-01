"use client";

import Link from "next/link";
import { useQuery } from "@apollo/client";
import { GET_ALL_PROJECTS } from "@/lib/graphql/queries";
import { mapProjectsList } from "@/lib/mappers/cms";
import { ProjectCard } from "@/components/ProjectCard";

export function ClientHome() {
  const { data, loading, error } = useQuery(GET_ALL_PROJECTS, {
    fetchPolicy: "network-only",
  });

  const projects = data ? mapProjectsList(data) : [];

  return (
    <section id="projects" className="max-w-6xl mx-auto px-4 py-20">
      <div className="flex items-end justify-between mb-10 gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold text-gray-50">
            Projects
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            {loading
              ? "Loading projects..."
              : projects.length > 0
                ? `${projects.length} project${projects.length === 1 ? "" : "s"}`
                : "Check back soon"}
          </p>
        </div>
        <Link
          href="/projects"
          className="text-sm text-cyan-400 hover:text-cyan-300 transition-colors font-medium"
        >
          See all →
        </Link>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-24 text-gray-600 gap-3">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-cyan-400"></div>
          <p className="text-sm">Loading projects...</p>
        </div>
      ) : error ? (
        <div className="flex flex-col items-center justify-center py-24 border border-dashed border-red-800 rounded-xl text-red-400 gap-3">
          <span className="text-4xl">⚠️</span>
          <p className="text-sm">
            Failed to load projects. Please check the backend service.
          </p>
        </div>
      ) : projects.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 border border-dashed border-gray-800 rounded-xl text-gray-600 gap-3">
          <span className="text-4xl">🚧</span>
          <p className="text-sm">No projects published yet — coming soon.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {projects.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </div>
      )}
    </section>
  );
}
