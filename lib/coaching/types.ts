export type Profile = {
  id: string;
  email: string | null;
  full_name: string | null;
  role: "coach" | "athlete";
  status?: "active" | "inactive";
  height_cm?: number | null;
  weight_kg?: number | null;
  age?: number | null;
  goal?: string | null;
  start_date?: string | null;
  daily_step_target?: number | null;
  daily_cardio_target_min?: number | null;
  daily_water_target_l?: number | null;
};

export type CoachingPlan = {
  id: string;
  coach_id: string;
  athlete_id: string;
  title: string;
  plan_data: unknown;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  description?: string | null;
  notes?: string | null;
  starts_on?: string | null;
  ends_on?: string | null;
  calories?: number | null;
  protein_g?: number | null;
  carbs_g?: number | null;
  fats_g?: number | null;
};

export type TrainingExercise = {
  id: string;
  name: string;
  sets: number;
  reps: string;
  rir: number | null;
  rest_seconds: number;
  notes: string;
  video_url?: string;
  imageUrl?: string;
  legacy_entry?: string;
};

export type TrainingDay = {
  id: string;
  day: string;
  exercises: TrainingExercise[];
  notes?: string;
};

export function localDate(date = new Date()): string {
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 10);
}

export function displayName(profile: Pick<Profile, "full_name" | "email">): string {
  return profile.full_name?.trim() || profile.email?.split("@")[0] || "Sporcu";
}

export function formatDate(value: string): string {
  return new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "short", year: "numeric" }).format(new Date(value.length === 10 ? `${value}T12:00:00` : value));
}
