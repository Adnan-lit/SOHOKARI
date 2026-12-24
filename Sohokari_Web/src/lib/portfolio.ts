/** How many pictures a portfolio can hold, as the backend allows (ProviderService.MAX_PORTFOLIO). */
export const MAX_PORTFOLIO = 6;

/** The list with the picture added at the end; unchanged if it's already there or the list is full. */
export function addPortfolioImage(list: string[], url: string): string[] {
  if (list.includes(url) || list.length >= MAX_PORTFOLIO) return list;
  return [...list, url];
}

export function removePortfolioImage(list: string[], url: string): string[] {
  return list.filter((u) => u !== url);
}
