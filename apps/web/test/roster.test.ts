import { describe, expect, it } from 'vitest';

import { identityKey } from '@lenex-entries/core';

import { filterAthletes, sortAthletes } from '../src/roster';

const athletes = [
  { firstName: 'Żaneta', lastName: 'Łącka', birthYear: 2011, gender: 'F' as const },
  { firstName: 'Jan', lastName: 'Nowak', birthYear: 2012, gender: 'M' as const },
  { firstName: 'Ada', lastName: 'Kowalska', birthYear: 2010, gender: 'F' as const },
];

describe('filterAthletes', () => {
  it('searches names without case or surrounding whitespace sensitivity', () => {
    expect(filterAthletes(athletes, '  ŁĄCKA ')).toEqual([athletes[0]]);
    expect(filterAthletes(athletes, 'jan')).toEqual([athletes[1]]);
  });

  it('searches by birth year and normalizes composed Unicode', () => {
    expect(filterAthletes(athletes, '2010')).toEqual([athletes[2]]);
    expect(filterAthletes(athletes, 'Z\u0307aneta')).toEqual([athletes[0]]);
  });

  it('searches by normalized source club names', () => {
    const clubs = new Map([
      [identityKey(athletes[0]), ['  UKS   Syrena Łódź ']],
      [identityKey(athletes[1]), ['MKS Fala']],
    ]);

    expect(filterAthletes(athletes, 'syrena', clubs)).toEqual([athletes[0]]);
    expect(filterAthletes(athletes, 'MKS  FALA', clubs)).toEqual([athletes[1]]);
    expect(filterAthletes(athletes, 'łódź', clubs)).toEqual([athletes[0]]);
  });

  it('returns a copy of the full list when the query is empty', () => {
    const result = filterAthletes(athletes, '   ');
    expect(result).toEqual(athletes);
    expect(result).not.toBe(athletes);
  });
});

describe('sortAthletes', () => {
  it('sorts by age, gender, or alphabetically without mutating the source list', () => {
    const mixedAges = [
      { ...athletes[0], birthYear: 2012 },
      { ...athletes[1], birthYear: 2010 },
      { ...athletes[2], birthYear: 2011 },
    ];

    expect(sortAthletes(mixedAges, 'age')).toEqual([mixedAges[1], mixedAges[2], mixedAges[0]]);
    expect(sortAthletes(athletes, 'alphabetical')).toEqual([athletes[2], athletes[0], athletes[1]]);
    expect(athletes).toEqual([
      { firstName: 'Żaneta', lastName: 'Łącka', birthYear: 2011, gender: 'F' },
      { firstName: 'Jan', lastName: 'Nowak', birthYear: 2012, gender: 'M' },
      { firstName: 'Ada', lastName: 'Kowalska', birthYear: 2010, gender: 'F' },
    ]);
  });

  it('sorts by gender and uses alphabetical order within each gender', () => {
    const mixedAges = [
      athletes[0],
      athletes[1],
      athletes[2],
      { firstName: 'Piotr', lastName: 'Baran', birthYear: 2009, gender: 'M' as const },
    ];

    expect(sortAthletes(mixedAges, 'gender')).toEqual([
      athletes[2],
      athletes[0],
      mixedAges[3],
      athletes[1],
    ]);
  });

  it('pins the most recently selected athlete at the top until they are deselected', () => {
    const selectedKeys = [identityKey(athletes[0]), identityKey(athletes[1])];

    expect(sortAthletes(athletes, 'alphabetical', selectedKeys)).toEqual([
      athletes[1],
      athletes[0],
      athletes[2],
    ]);
    expect(sortAthletes(athletes, 'alphabetical', [selectedKeys[0]])).toEqual([
      athletes[0],
      athletes[2],
      athletes[1],
    ]);
  });

  it('returns collapsed selected athletes to the chosen sort order', () => {
    const activeKey = identityKey(athletes[1]);
    const selectedKeys = [identityKey(athletes[0]), activeKey];

    expect(sortAthletes(athletes, 'alphabetical', selectedKeys, [activeKey])).toEqual([
      athletes[0],
      athletes[2],
      athletes[1],
    ]);
    expect(sortAthletes(athletes, 'alphabetical', [activeKey], [activeKey])).toEqual([
      athletes[2],
      athletes[0],
      athletes[1],
    ]);
  });
});
