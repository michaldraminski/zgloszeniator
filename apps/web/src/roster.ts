import { identityKey, type IncomingAthlete } from '@lenex-entries/core';

export type AthleteSortOrder = 'alphabetical' | 'age' | 'gender';

export function sortAthletes(
  athletes: readonly IncomingAthlete[],
  order: AthleteSortOrder,
  selectedAthleteKeys: readonly string[] = [],
  collapsedAthleteKeys: readonly string[] = [],
): IncomingAthlete[] {
  const collapsedKeys = new Set(collapsedAthleteKeys);
  const recentSelectedKeys = [...new Set(selectedAthleteKeys.filter((key) => !collapsedKeys.has(key)))].reverse();
  const selectedOrder = new Map(recentSelectedKeys.map((key, index) => [key, index]));
  const collator = new Intl.Collator('pl', { sensitivity: 'base' });

  return [...athletes].sort((left, right) => {
    const leftSelectedOrder = selectedOrder.get(identityKey(left));
    const rightSelectedOrder = selectedOrder.get(identityKey(right));
    if (leftSelectedOrder !== undefined || rightSelectedOrder !== undefined) {
      if (leftSelectedOrder === undefined) return 1;
      if (rightSelectedOrder === undefined) return -1;
      if (leftSelectedOrder !== rightSelectedOrder) {
        return leftSelectedOrder - rightSelectedOrder;
      }
    }

    const alphabeticalOrder =
      collator.compare(left.lastName, right.lastName) ||
      collator.compare(left.firstName, right.firstName) ||
      left.birthYear - right.birthYear;

    if (order === 'age') {
      return left.birthYear - right.birthYear || alphabeticalOrder;
    }
    if (order === 'gender') {
      return collator.compare(left.gender, right.gender) || alphabeticalOrder;
    }
    return alphabeticalOrder;
  });
}

export function filterAthletes(
  athletes: readonly IncomingAthlete[],
  query: string,
  clubNamesByAthleteKey: ReadonlyMap<string, readonly string[]> = new Map(),
): IncomingAthlete[] {
  const normalizedQuery = query.normalize('NFC').trim().replace(/\s+/g, ' ').toLocaleLowerCase('pl');
  if (!normalizedQuery) {
    return [...athletes];
  }

  return athletes.filter((athlete) =>
    [
      athlete.lastName,
      athlete.firstName,
      String(athlete.birthYear),
      ...(clubNamesByAthleteKey.get(identityKey(athlete)) ?? []),
    ]
      .some((value) => value.normalize('NFC').trim().replace(/\s+/g, ' ').toLocaleLowerCase('pl').includes(normalizedQuery)),
  );
}
