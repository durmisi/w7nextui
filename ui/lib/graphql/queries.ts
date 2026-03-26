import { gql } from '@apollo/client';

export const GET_LANDING_PAGE_BY_SLUG = gql`
  query GetLandingPage($slug: ID!) {
    landingPage(id: $slug, idType: SLUG) {
      id
      title
      slug
      seo {
        fullHead
        metaDesc
        title
      }
      hero {
        heading
        subheading
        ctaText
      }
      features {
        title
        description
      }
      pricingPlans {
        title
        price
        description
      }
    }
  }
`;

export const GET_BLOG_POST_BY_SLUG = gql`
  query GetBlogPost($slug: ID!) {
    post(id: $slug, idType: SLUG) {
      id
      title
      slug
      content
      date
      author {
        node {
          name
        }
      }
      categories {
        nodes {
          name
          slug
        }
      }
      seo {
        title
        metaDesc
      }
    }
  }
`;

export const GET_SLUGS = gql`
  query GetSlugs {
    landingPages(first: 100) {
      nodes {
        slug
      }
    }
    posts(first: 100) {
      nodes {
        slug
      }
    }
  }
`;
