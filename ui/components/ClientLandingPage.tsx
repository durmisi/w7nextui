"use client";

import { useQuery } from "@apollo/client";
import { notFound } from "next/navigation";
import { GET_LANDING_PAGE_BY_SLUG } from "@/lib/graphql/queries";
import { mapLandingPage } from "@/lib/mappers/cms";
import { Hero } from "@/components/Hero";
import { FeatureList } from "@/components/FeatureList";
import { PricingTable } from "@/components/PricingTable";

interface ClientLandingPageProps {
  slug: string;
}

export function ClientLandingPage({ slug }: ClientLandingPageProps) {
  const { data, loading, error } = useQuery(GET_LANDING_PAGE_BY_SLUG, {
    variables: { slug },
    fetchPolicy: "network-only",
  });

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-64 text-gray-600 gap-3">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-cyan-400"></div>
        <p className="text-sm">Loading page...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-64 border border-dashed border-red-800 rounded-xl text-red-400 gap-3">
        <span className="text-4xl">⚠️</span>
        <p className="text-sm">
          Failed to load page. Please check the backend service.
        </p>
      </div>
    );
  }

  const landing = data ? mapLandingPage(data) : null;
  if (!landing) return notFound();

  return (
    <>
      <Hero
        heading={landing.hero.heading}
        subheading={landing.hero.subheading}
        ctaText={landing.hero.ctaText}
      />
      <FeatureList features={landing.features} />
      <PricingTable plans={landing.pricingPlans} />
    </>
  );
}
