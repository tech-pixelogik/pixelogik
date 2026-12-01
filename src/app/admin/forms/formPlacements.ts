import { getCareersContent } from "@/app/admin/pages/careers/actions";
import { getContactContent } from "@/app/admin/pages/contact/actions";
import { getCallToActionContent } from "@/app/admin/call-to-action/actions";
import { resolveFormIdForRole } from "@/lib/forms/customFormSchemas";

export type FormPlacementKind = "role" | "specialty" | "contact" | "cta";

export interface FormPlacement {
  formId: string;
  kind: FormPlacementKind;
  label: string;
  href: string;
}

// Collects every place on the site that opens a custom form, using the same
// fallbacks as the public pages so the admin view matches what visitors get.
export async function getFormPlacements(): Promise<FormPlacement[]> {
  const [careers, contact, cta] = await Promise.all([
    getCareersContent().catch(() => null),
    getContactContent().catch(() => null),
    getCallToActionContent().catch(() => null),
  ]);

  const placements: FormPlacement[] = [];

  for (const role of careers?.rolesSection?.roles || []) {
    placements.push({
      formId: role.formId || resolveFormIdForRole(role.title || role.id),
      kind: "role",
      label: role.title || role.id,
      href: "/admin/pages/careers",
    });
  }

  placements.push({
    formId:
      careers?.specialty?.formId ||
      careers?.freelancerSection?.formId ||
      "freelancers-circle",
    kind: "specialty",
    label: "Careers · Specialty Section",
    href: "/admin/pages/careers",
  });

  placements.push({
    formId: contact?.formSection?.formId || "contact-cta",
    kind: "contact",
    label: "Contact Page",
    href: "/admin/pages/contact",
  });

  placements.push({
    formId: cta?.formId || "contact-cta",
    kind: "cta",
    label: "Global Call to Action",
    href: "/admin/call-to-action",
  });

  return placements;
}
