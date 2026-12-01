import { getCustomForms } from "./actions";
import { getFormPlacements } from "./formPlacements";
import FormsManager from "./FormsManager";

export const dynamic = "force-dynamic";

export default async function AdminFormsPage() {
  const [forms, placements] = await Promise.all([
    getCustomForms(),
    getFormPlacements(),
  ]);

  return (
    <div className="max-w-6xl mx-auto space-y-8 font-dm-sans animate-in fade-in duration-500 pb-16">
      <FormsManager initialForms={forms} placements={placements} />
    </div>
  );
}
