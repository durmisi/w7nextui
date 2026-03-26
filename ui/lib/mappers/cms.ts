export type LandingPageModel = {
  id: string;
  title: string;
  slug: string;
  seo: {
    title?: string;
    description?: string;
  };
  hero: {
    heading?: string;
    subheading?: string;
    ctaText?: string;
  };
  features: Array<{ title?: string; description?: string }>;
  pricingPlans: Array<{ title?: string; price?: string; description?: string }>;
};

export type BlogPostModel = {
  id: string;
  title: string;
  slug: string;
  content: string;
  date: string;
  author: string;
  categories: Array<{ name: string; slug: string }>;
  seo: {
    title?: string;
    description?: string;
  };
};

export function mapLandingPage(raw: any): LandingPageModel | null {
  if (!raw?.landingPage) return null;
  const rawLanding = raw.landingPage;

  return {
    id: rawLanding.id,
    title: rawLanding.title || '',
    slug: rawLanding.slug || '',
    seo: {
      title: rawLanding.seo?.title || rawLanding.title || '',
      description: rawLanding.seo?.metaDesc || '',
    },
    hero: {
      heading: rawLanding.hero?.heading || '',
      subheading: rawLanding.hero?.subheading || '',
      ctaText: rawLanding.hero?.ctaText || '',
    },
    features: Array.isArray(rawLanding.features)
      ? rawLanding.features.map((feature: any) => ({
          title: feature?.title || '',
          description: feature?.description || '',
        }))
      : [],
    pricingPlans: Array.isArray(rawLanding.pricingPlans)
      ? rawLanding.pricingPlans.map((p: any) => ({
          title: p.title || '',
          price: p.price || '',
          description: p.description || '',
        }))
      : [],
  };
}

export function mapBlogPost(raw: any): BlogPostModel | null {
  if (!raw?.post) return null;
  const post = raw.post;

  return {
    id: post.id,
    title: post.title || '',
    slug: post.slug || '',
    content: post.content || '',
    date: post.date || '',
    author: post.author?.node?.name || 'Unknown',
    categories: Array.isArray(post.categories?.nodes)
      ? post.categories.nodes.map((cat: any) => ({
          name: cat.name || '',
          slug: cat.slug || '',
        }))
      : [],
    seo: {
      title: post.seo?.title || post.title || '',
      description: post.seo?.metaDesc || '',
    },
  };
}
