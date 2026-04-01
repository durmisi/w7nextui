// Force dynamic rendering since GraphQL endpoint may not be available during build
export const dynamic = "force-dynamic";

import { ClientProjectPage } from "@/components/ClientProjectPage";

type Props = {
  params: Promise<{ slug: string }>;
};

const ProjectPage = async ({ params }: Props) => {
  const { slug } = await params;
  return <ClientProjectPage slug={slug} />;
};

export default ProjectPage;
