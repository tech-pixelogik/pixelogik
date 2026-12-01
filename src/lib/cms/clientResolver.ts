import { stripHtmlAndEntities } from "@/lib/text/richText";
import { type ClientLogoItem } from "./clients";

/**
 * Mapping of legacy uploaded logo filenames / patterns to canonical client names and library filenames.
 */
export interface LegacyClientMapping {
  name: string;
  libraryFilename?: string;
  aliases?: string[];
}

export const LEGACY_CLIENT_MAP: Record<string, LegacyClientMapping> = {
  // Abu Dhabi Government Entities
  "logo-04": {
    name: "Department of Government Enablement, Abu Dhabi",
    libraryFilename: "1792999773595_Department_of_Government_Enablement_DGE_Logo.webp",
    aliases: ["client_list-05", "dge", "government_enablement", "government enablement"],
  },
  "client_list-05": {
    name: "Department of Government Enablement, Abu Dhabi",
    libraryFilename: "1792999773595_Department_of_Government_Enablement_DGE_Logo.webp",
  },
  "logo-02": {
    name: "Department of Community Development (DCD), Abu Dhabi",
    aliases: ["community_development", "dcd", "community development"],
  },
  "logo-03": {
    name: "Tamm Abu Dhabi",
    libraryFilename: "1793000168533_Tamm_Abu_Dhabi_Logo.webp",
    aliases: ["client_list-11", "tamm"],
  },
  "client_list-11": {
    name: "Tamm Abu Dhabi",
    libraryFilename: "1793000168533_Tamm_Abu_Dhabi_Logo.webp",
  },
  "logo-01": {
    name: "Medeem",
    aliases: ["medeem"],
  },
  "department_of_municipalities": {
    name: "Department of Municipalities and Transport (DMT), Abu Dhabi",
    libraryFilename: "1792999908080_Department_of_Municipalities_and_Transport__DMT__Logo.webp",
    aliases: ["dmt"],
  },
  "client_list-97": {
    name: "Make it in the Emirates",
    libraryFilename: "1793262159577_Make_It_In_the_Emirates_Logo.webp",
    aliases: ["make_it_in_the_emirates"],
  },
  "client_list-63": {
    name: "Shashat",
    aliases: ["shashat"],
  },
  "client_list-12": {
    name: "Mawaheb",
    libraryFilename: "1793018233296_Client_list-12.webp",
  },
  "client_list-46": {
    name: "Al Masaood Group",
    libraryFilename: "1793018328301_Client_list-46.webp",
  },
  "client_list-50": {
    name: "Acer",
    libraryFilename: "1793018279032_Client_list-50.webp",
  },
  "f1": {
    name: "Formula 1",
    aliases: ["formula-one", "formula-1", "formula 1"],
  },
};

/**
 * Strips URL parameters, path prefixes, timestamps, and extensions to find base slug.
 */
export function extractLogoBasename(url: string): string {
  if (!url) return "";
  try {
    const raw = decodeURIComponent(url);
    const withoutQuery = raw.split("?")[0];
    const filename = withoutQuery.split("/").pop() || "";
    // Remove timestamp prefix like 1794388989069_
    const withoutTimestamp = filename.replace(/^\d+[_]/, "");
    // Remove extension
    const withoutExt = withoutTimestamp.replace(/\.[a-zA-Z0-9]+$/, "");
    return withoutExt.toLowerCase().trim();
  } catch {
    return "";
  }
}

/**
 * Resolves a logo URL to its canonical client name and matching library URL (if available).
 */
export function resolveClientForLogo(
  url: string,
  libraryClients: ClientLogoItem[] = []
): { name: string; libraryUrl?: string } {
  if (!url) return { name: "" };

  const cleanUrl = url.trim();
  const baseName = extractLogoBasename(cleanUrl);

  // 1. Direct match in library clients by URL
  if (Array.isArray(libraryClients) && libraryClients.length > 0) {
    const exactMatch = libraryClients.find((c) => c.src && c.src.trim() === cleanUrl);
    if (exactMatch) {
      return {
        name: stripHtmlAndEntities(exactMatch.name),
        libraryUrl: exactMatch.src,
      };
    }

    // 2. Match by decoded basename against library clients
    const basenameMatch = libraryClients.find((c) => {
      if (!c.src) return false;
      const cBase = extractLogoBasename(c.src);
      if (cBase && baseName && (cBase === baseName || cBase.includes(baseName) || baseName.includes(cBase))) {
        return true;
      }
      const cCleanName = stripHtmlAndEntities(c.name).toLowerCase();
      if (baseName && (cCleanName.includes(baseName) || baseName.includes(cCleanName))) {
        return true;
      }
      return false;
    });

    if (basenameMatch) {
      return {
        name: stripHtmlAndEntities(basenameMatch.name),
        libraryUrl: basenameMatch.src,
      };
    }
  }

  // 3. Match against LEGACY_CLIENT_MAP
  for (const [key, mapping] of Object.entries(LEGACY_CLIENT_MAP)) {
    const keyLower = key.toLowerCase();
    const isDirectMatch = baseName === keyLower || baseName.includes(keyLower);
    const isAliasMatch = mapping.aliases?.some(
      (a) => baseName === a.toLowerCase() || baseName.includes(a.toLowerCase())
    );

    if (isDirectMatch || isAliasMatch) {
      // Look up if this mapped client exists in libraryClients to get official logo URL
      let matchedLibUrl: string | undefined;
      if (Array.isArray(libraryClients) && libraryClients.length > 0) {
        if (mapping.libraryFilename) {
          const libByFile = libraryClients.find(
            (c) => c.src && c.src.toLowerCase().includes(mapping.libraryFilename!.toLowerCase())
          );
          if (libByFile) matchedLibUrl = libByFile.src;
        }

        if (!matchedLibUrl) {
          const mapNameLower = mapping.name.toLowerCase();
          const libByName = libraryClients.find((c) => {
            const cleanCName = stripHtmlAndEntities(c.name).toLowerCase();
            return (
              cleanCName === mapNameLower ||
              cleanCName.includes(mapNameLower) ||
              mapNameLower.includes(cleanCName)
            );
          });
          if (libByName) matchedLibUrl = libByName.src;
        }
      }

      return {
        name: mapping.name,
        libraryUrl: matchedLibUrl,
      };
    }
  }

  // 4. Fallback: try formatting the baseName into title case if it looks like words
  if (baseName && !baseName.startsWith("http")) {
    const words = baseName.replace(/[-_]+/g, " ").replace(/\s+/g, " ").trim();
    if (words.length > 1) {
      const titleCase = words
        .split(" ")
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(" ");
      return { name: titleCase };
    }
  }

  return { name: "" };
}

/**
 * Resolves an entire array of logos and logo names, upgrading custom upload URLs to library URLs where possible.
 */
export function resolveAllProjectLogos(
  logos: string[] = [],
  logoNames: string[] = [],
  libraryClients: ClientLogoItem[] = []
): {
  logos: string[];
  logoNames: string[];
  defaultClientName: string;
} {
  const safeLogos = Array.isArray(logos) ? logos.filter(Boolean) : [];
  const safeNames = Array.isArray(logoNames) ? [...logoNames] : [];

  const outLogos: string[] = [];
  const outNames: string[] = [];

  for (let i = 0; i < safeLogos.length; i++) {
    const logoUrl = safeLogos[i];
    const existingName = (safeNames[i] || "").trim();
    const resolved = resolveClientForLogo(logoUrl, libraryClients);

    // Prefer library URL if available and the existing URL was an uploaded temp/custom path
    const effectiveLogo = resolved.libraryUrl || logoUrl;
    outLogos.push(effectiveLogo);

    // If existing name is already filled with a real client name, keep it; otherwise use resolved name
    const effectiveName = existingName || resolved.name;
    outNames.push(effectiveName);
  }

  const defaultClientName = outNames[0] || "";

  return {
    logos: outLogos,
    logoNames: outNames,
    defaultClientName,
  };
}
