import { getServicesOfferings } from "./actions";
import ServicesManager from "./ServicesManager";
import { ServiceOfferingItem, DEFAULT_SERVICES } from "@/data/services-catalog";

export const dynamic = "force-dynamic";

export default async function ServicesAdminPage() {
  let services: ServiceOfferingItem[] = DEFAULT_SERVICES;

  try {
    services = await getServicesOfferings();
  } catch (err) {
    console.error("Error loading services content:", err);
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8 font-dm-sans animate-in fade-in duration-500 pb-16">
      <ServicesManager initialServices={services} />
    </div>
  );
}
