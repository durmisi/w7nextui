import Link from "next/link";

export default function Home() {
  return (
    <main className="p-8">
      <h1 className="text-4xl font-bold">w7nextui Headless CMS Starter</h1>
      <p className="mt-4">Next.js + WordPress (WPGraphQL) platform scaffold.</p>
      <ul className="mt-6 space-y-2">
        <li>
          <Link href="/blog/sample-blog" className="text-blue-600 underline">
            /blog/[slug] sample route
          </Link>
        </li>
        <li>
          <Link href="/sample-landing" className="text-blue-600 underline">
            /[slug] sample landing route
          </Link>
        </li>
      </ul>
    </main>
  );
}
