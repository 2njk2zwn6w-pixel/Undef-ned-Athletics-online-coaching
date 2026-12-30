import catalog from "@/public/exercises/talktofit-v2/catalog.json";

export type TalktofitExercise = {
  id: string; name: string; muscles: {name: string; share: number}[];
  mistakes: {id: string; label: string; region: string}[];
  frames: number; fps: number; set: string;
};
export const TALKT0FIT_DATA = "/exercises/talktofit-v2";
export const EXERCISES_3D: readonly TalktofitExercise[] = catalog;
const normalize = (s: string) => s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[-–—_]/g, " ").replace(/\s+/g, " ").trim();
const byName = new Map(EXERCISES_3D.map(e => [normalize(e.name), e]));
const byId = new Map(EXERCISES_3D.map(e => [e.id, e]));
export const findExercise3D = (name: string) => byName.get(normalize(name));
export const findExercise3DById = (id: string) => byId.get(id);
