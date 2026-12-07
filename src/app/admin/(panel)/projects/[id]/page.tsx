import { notFound } from "next/navigation";
import { requireAdminPage } from "@/lib/auth.ts";
import { getProject } from "@/lib/projects.ts";
import { MAX_VIDEO_BYTES } from "@/lib/storage.ts";
import { ProjectEditor } from "@/components/admin/project-editor";

export default async function EditProjectPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage();
  const project = getProject((await params).id);
  if (!project) notFound();
  return <ProjectEditor initial={project} maxBytes={MAX_VIDEO_BYTES} />;
}
