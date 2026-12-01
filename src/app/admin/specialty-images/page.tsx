import { getSavedSpecialtyImages } from "./actions";
import { getShowcaseContent } from "@/app/admin/portfolio/actions";
import SpecialtyImagesManager from "./SpecialtyImagesManager";
import { PortfolioShowcaseItem } from "@/data/portfolio-defaults";

export const dynamic = "force-dynamic";

export default async function SpecialtyImagesAdminPage() {
  let savedImages: string[] = [];
  let portfolioItems: PortfolioShowcaseItem[] = [];

  try {
    const [saved, showcase] = await Promise.all([
      getSavedSpecialtyImages(),
      getShowcaseContent(),
    ]);
    savedImages = saved;
    portfolioItems = showcase.items;
  } catch (err) {
    console.error("Error loading specialty images page:", err);
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8 font-dm-sans animate-in fade-in duration-500 pb-16">
      <SpecialtyImagesManager initialImages={savedImages} portfolioItems={portfolioItems} />
    </div>
  );
}
