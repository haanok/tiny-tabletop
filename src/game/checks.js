/**
 * The party's skills. A check is made by whoever is best at it, so the party's
 * strengths matter: the Rogue spots things, the Cleric reads people and gods.
 */
export const PARTY = {
  fighter: { strength: 4, athletics: 4, intimidation: 3 },
  rogue: { dexterity: 4, perception: 3, sleight: 5, stealth: 5 },
  cleric: { religion: 4, insight: 3, medicine: 3, persuasion: 3 },
  wizard: { arcana: 5, investigation: 4, history: 3 },
};

export function bestAt(skill) {
  let best = { role: 'fighter', bonus: 0 };
  for (const [role, skills] of Object.entries(PARTY)) {
    const b = skills[skill] ?? 0;
    if (b > best.bonus) best = { role, bonus: b };
  }
  return best;
}

/** Chance a single d20 + bonus check beats dc (natural 20 always hits, natural 1 always misses). */
export const checkChance = (bonus, dc) => Math.min(0.95, Math.max(0.05, (21 - (dc - bonus)) / 20));
