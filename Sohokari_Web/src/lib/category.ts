import { SERVICE_CATEGORIES } from "@sohokari/api-types";

const ENGLISH = new Map<string, string>(SERVICE_CATEGORIES.map((c) => [c.key, c.label]));

function titleCase(code: string): string {
  return code
    .toLowerCase()
    .split("_")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

/**
 * A service category's name: from the dictionary when a translator is given (client pages),
 * else the shared English name (server pages). Unknown codes are title-cased: NEW_THING → "New Thing".
 */
export function categoryLabel(category: string | null | undefined, t?: (key: string) => string): string {
  if (!category) return "";
  const key = `category.${category}`;
  const translated = t?.(key);
  if (translated && translated !== key) return translated;
  return ENGLISH.get(category) ?? titleCase(category);
}
