import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import library from "@/data/exercise-animation-catalog.json";
import ExerciseAnimationLibrary from "./exercise-animation-library";

export const dynamic = "force-dynamic";

export default async function ExerciseLibraryPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  return <ExerciseAnimationLibrary exercises={library.filter(exercise => exercise.animated)} />;
}
