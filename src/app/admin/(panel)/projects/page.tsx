import { requireAdminPage } from "@/lib/auth.ts";
import { listProjects } from "@/lib/projects.ts";
import { ProjectManager } from "@/components/admin/project-manager";

export default async function ProjectsPage() {
  await requireAdminPage();
  return <ProjectManager initial={listProjects()} />;
}
