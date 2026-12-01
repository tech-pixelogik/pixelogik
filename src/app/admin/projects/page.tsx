import { getProjectsContent, getProjectOptions } from "./actions";
import ProjectsManager from "./ProjectsManager";
import { ProjectItem, DEFAULT_PROJECTS } from "@/data/projects-page-defaults";
import { DEFAULT_CATEGORY_OPTIONS, DEFAULT_PROJECT_SERVICE_OPTIONS } from "./projectOptions";

export const dynamic = "force-dynamic";

export default async function ProjectsAdminPage() {
  let projects: ProjectItem[] = DEFAULT_PROJECTS;
  try {
    projects = await getProjectsContent();
  } catch (err) {
    console.error("Error loading projects content:", err);
  }

  const saved = await getProjectOptions().catch(() => null);
  const options = {
    categories: saved?.categories?.length ? saved.categories : DEFAULT_CATEGORY_OPTIONS,
    services: saved?.services?.length ? saved.services : DEFAULT_PROJECT_SERVICE_OPTIONS,
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8 font-dm-sans animate-in fade-in duration-500 pb-16">
      <ProjectsManager initialProjects={projects} initialOptions={options} />
    </div>
  );
}
