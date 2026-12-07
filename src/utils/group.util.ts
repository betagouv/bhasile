export const groupByAlphabetical = <T, K extends string | null>(
  items: T[],
  getKey: (item: T) => K
): Group<T, K>[] =>
  [...new Set(items.map(getKey))]
    .sort((firstKey, secondKey) =>
      (firstKey ?? "").localeCompare(secondKey ?? "", "fr")
    )
    .map((key) => ({
      key,
      items: items.filter((item) => getKey(item) === key),
    }));

export type Group<T, K extends string | null = string> = {
  key: K;
  items: T[];
};
