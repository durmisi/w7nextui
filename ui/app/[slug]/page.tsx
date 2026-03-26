import { notFound } from "next/navigation";
import { apolloClient } from "@/lib/graphql/client";
import { GET_LANDING_PAGE_BY_SLUG, GET_SLUGS } from "@/lib/graphql/queries";
import { mapLandingPage } from "@/lib/mappers/cms";
import { Hero } from "@/components/Hero";
import { FeatureList } from "@/components/FeatureList";
import { PricingTable } from "@/components/PricingTable";
import { NextSeo } from "next-seo";

type Props = {
  params: { slug: string };
};

export async function generateStaticParams() {
  const { data } = await apolloClient.query({ query: GET_SLUGS });
  const paths = [] as Array<{ slug: string }>;

  data?.landingPages?.nodes?.forEach((node: any) => {
    if (node?.slug) paths.push({ slug: node.slug });
  });

  return paths;
}

const LandingPage = async ({ params }: Props) => {
  const { slug } = params;
  const { data } = await apolloClient.query({
    query: GET_LANDING_PAGE_BY_SLUG,
    variables: { slug },
  });
  const landing = mapLandingPage(data);
  if (!landing) return notFound();

  return (
    <>
      <NextSeo
        title={landing.seo.title || landing.title}
        description={landing.seo.description || ""}
      />
      <main>
        <Hero
          heading={landing.hero.heading}
          subheading={landing.hero.subheading}
          ctaText={landing.hero.ctaText}
        />
        <FeatureList features={landing.features} />
        <PricingTable plans={landing.pricingPlans} />
      </main>
    </>
  );
};

export default LandingPage;
