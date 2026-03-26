import { notFound } from "next/navigation";
import { apolloClient } from "@/lib/graphql/client";
import { GET_BLOG_POST_BY_SLUG, GET_SLUGS } from "@/lib/graphql/queries";
import { mapBlogPost } from "@/lib/mappers/cms";
import { NextPage } from "next";
import { NextSeo } from "next-seo";

type Props = {
  params: { slug: string };
};

export async function generateStaticParams() {
  const { data } = await apolloClient.query({ query: GET_SLUGS });
  const paths = [] as Array<{ slug: string }>;

  data?.posts?.nodes?.forEach((node: any) => {
    if (node?.slug) paths.push({ slug: node.slug });
  });

  return paths;
}

const BlogPostPage = async ({ params }: Props) => {
  const { slug } = params;
  const { data } = await apolloClient.query({
    query: GET_BLOG_POST_BY_SLUG,
    variables: { slug },
  });
  const blogPost = mapBlogPost(data);
  if (!blogPost) return notFound();

  return (
    <>
      <NextSeo
        title={blogPost.seo.title || blogPost.title}
        description={blogPost.seo.description || ""}
      />
      <main className="p-8">
        <h1 className="text-4xl font-bold">{blogPost.title}</h1>
        <div className="text-sm text-gray-500 mb-6">
          By {blogPost.author} • {new Date(blogPost.date).toLocaleDateString()}
        </div>
        <article
          dangerouslySetInnerHTML={{ __html: blogPost.content }}
          className="prose max-w-none"
        />
      </main>
    </>
  );
};

export default BlogPostPage;
