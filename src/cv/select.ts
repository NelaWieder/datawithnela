/**
 * Picks entries by id, in the order a CV document asks for. An unknown or repeated
 * id fails the build, so a version for a job offer can neither lose a fact to a typo
 * nor point at one that does not exist.
 */
export function select<T extends { id: string }>(
  entries: readonly T[],
  ids: readonly string[],
  what: string,
): T[] {
  if (new Set(ids).size !== ids.length) {
    throw new Error(`The CV lists the same ${what} twice: ${ids.join(', ')}.`);
  }
  return ids.map((id) => {
    const entry = entries.find((candidate) => candidate.id === id);
    if (!entry) {
      const known = entries.map((candidate) => candidate.id).join(', ');
      throw new Error(
        `The CV asks for the ${what} "${id}", which does not exist. Known: ${known}.`,
      );
    }
    return entry;
  });
}
