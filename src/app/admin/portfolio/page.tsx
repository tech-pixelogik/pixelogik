import { getShowcaseContent } from "./actions";
import ShowcaseManager from "./ShowcaseManager";
import {
  PortfolioShowcaseItem,
  DEFAULT_SHOWCASE_ITEMS,
  DEFAULT_SUBCATEGORIES_BY_TYPE,
} from "@/data/portfolio-defaults";

export const dynamic = "force-dynamic";

export default async function PortfolioShowcaseAdminPage() {
  let items: PortfolioShowcaseItem[] = DEFAULT_SHOWCASE_ITEMS;
  let subcategoriesByType: Record<string, string[]> = DEFAULT_SUBCATEGORIES_BY_TYPE;

  try {
    const data = await getShowcaseContent();
    if (data) {
      items = data.items;
      subcategoriesByType = data.subcategoriesByType;
    }
  } catch (err) {
    console.error("Error loading portfolio showcase content:", err);
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8 font-dm-sans animate-in fade-in duration-500 pb-16">
      <ShowcaseManager
        initialItems={items}
        initialSubcategories={subcategoriesByType}
      />
    </div>
  );
}
