import { findExerciseGuide, normalizeExerciseAlias } from "./exercise-guides";
import type { TrainingExercise } from "./types";

type RenameFields = Pick<TrainingExercise, "name" | "imageUrl" | "video_url" | "notes">;

export function renameExercise(original: RenameFields, name: string, selectedGuideId?: string): RenameFields {
  const before = normalizeExerciseAlias(original.name);
  const after = normalizeExerciseAlias(name);
  const originalGuide = findExerciseGuide(original.name)?.id;
  const nextGuide = selectedGuideId ?? findExerciseGuide(name)?.id;
  const same = (
    Boolean(originalGuide && nextGuide && originalGuide === nextGuide) ||
    (before === after && (!selectedGuideId || !originalGuide || originalGuide === selectedGuideId))
  );
  return {
    name,
    imageUrl: same ? original.imageUrl : undefined,
    video_url: same ? original.video_url : undefined,
    notes: same ? original.notes : "",
  };
}
