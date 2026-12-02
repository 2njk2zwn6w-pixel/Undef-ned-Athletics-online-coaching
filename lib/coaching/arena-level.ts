/**
 * Cosmetic Arena character level. This is deliberately separate from the main
 * coaching XP (meals/check-ins), and never changes raid damage or rewards.
 * Based only on completed workouts reported by arena_inventory.
 */
export const ARENA_WORKOUT_XP = 100;
export const ARENA_LEVEL_XP = 500;

export type ArenaLevel = {
  level: number;
  totalXp: number;
  currentXp: number;
  targetXp: number;
  remainingWorkouts: number;
};

export function arenaLevelFromWorkouts(workouts: number): ArenaLevel {
  const count = Number.isFinite(workouts) ? Math.max(0, Math.floor(workouts)) : 0;
  const totalXp = count * ARENA_WORKOUT_XP;
  const level = Math.floor(totalXp / ARENA_LEVEL_XP) + 1;
  const currentXp = totalXp % ARENA_LEVEL_XP;
  return {
    level,
    totalXp,
    currentXp,
    targetXp: ARENA_LEVEL_XP,
    remainingWorkouts: Math.ceil((ARENA_LEVEL_XP - currentXp) / ARENA_WORKOUT_XP),
  };
}
