/** Added exercise names requested for home/calisthenics and gym programs.
 * New entries deliberately share a neutral illustration until movement-specific art is reviewed.
 * They must not point to an unrelated exercise photo.
 */
import type { ExerciseGuide } from "./exercise-guides";
export type ExerciseLocation = "home" | "gym";
export const NEW_EXERCISE_CATALOG: ReadonlyArray<{ id: string; name: string; category: string; location: ExerciseLocation }> = [
  {
    "name": "Incline Push Up",
    "category": "Göğüs",
    "location": "home",
    "id": "incline-push-up"
  },
  {
    "name": "Decline Push Up",
    "category": "Göğüs",
    "location": "home",
    "id": "decline-push-up"
  },
  {
    "name": "Wide Grip Push Up",
    "category": "Göğüs",
    "location": "home",
    "id": "wide-grip-push-up"
  },
  {
    "name": "Close Grip Push Up",
    "category": "Göğüs",
    "location": "home",
    "id": "close-grip-push-up"
  },
  {
    "name": "Knee Push Up",
    "category": "Göğüs",
    "location": "home",
    "id": "knee-push-up"
  },
  {
    "name": "Archer Push Up",
    "category": "Göğüs",
    "location": "home",
    "id": "archer-push-up"
  },
  {
    "name": "Pike Push Up",
    "category": "Göğüs",
    "location": "home",
    "id": "pike-push-up"
  },
  {
    "name": "Elevated Pike Push Up",
    "category": "Göğüs",
    "location": "home",
    "id": "elevated-pike-push-up"
  },
  {
    "name": "Explosive (Clap) Push Up",
    "category": "Göğüs",
    "location": "home",
    "id": "explosive-clap-push-up"
  },
  {
    "name": "Hindu Push Up",
    "category": "Göğüs",
    "location": "home",
    "id": "hindu-push-up"
  },
  {
    "name": "Dive Bomber Push Up",
    "category": "Göğüs",
    "location": "home",
    "id": "dive-bomber-push-up"
  },
  {
    "name": "Spiderman Push Up",
    "category": "Göğüs",
    "location": "home",
    "id": "spiderman-push-up"
  },
  {
    "name": "Pseudo Planche Push Up",
    "category": "Göğüs",
    "location": "home",
    "id": "pseudo-planche-push-up"
  },
  {
    "name": "Sphinx Push Up",
    "category": "Göğüs",
    "location": "home",
    "id": "sphinx-push-up"
  },
  {
    "name": "Typewriter Push Up",
    "category": "Göğüs",
    "location": "home",
    "id": "typewriter-push-up"
  },
  {
    "name": "Inverted Row (Table Row)",
    "category": "Sırt",
    "location": "home",
    "id": "inverted-row-table-row"
  },
  {
    "name": "Towel Row",
    "category": "Sırt",
    "location": "home",
    "id": "towel-row"
  },
  {
    "name": "Superman",
    "category": "Sırt",
    "location": "home",
    "id": "superman"
  },
  {
    "name": "Superman Hold",
    "category": "Sırt",
    "location": "home",
    "id": "superman-hold"
  },
  {
    "name": "Alternating Superman",
    "category": "Sırt",
    "location": "home",
    "id": "alternating-superman"
  },
  {
    "name": "Reverse Snow Angels",
    "category": "Sırt",
    "location": "home",
    "id": "reverse-snow-angels"
  },
  {
    "name": "Prone Y-T-W Raises",
    "category": "Sırt",
    "location": "home",
    "id": "prone-y-t-w-raises"
  },
  {
    "name": "Scapular Pull Up",
    "category": "Sırt",
    "location": "home",
    "id": "scapular-pull-up"
  },
  {
    "name": "Scapular Push Up",
    "category": "Sırt",
    "location": "home",
    "id": "scapular-push-up"
  },
  {
    "name": "Archer Pull Up",
    "category": "Sırt",
    "location": "home",
    "id": "archer-pull-up"
  },
  {
    "name": "Typewriter Pull Up",
    "category": "Sırt",
    "location": "home",
    "id": "typewriter-pull-up"
  },
  {
    "name": "L-Sit Pull Up",
    "category": "Sırt",
    "location": "home",
    "id": "l-sit-pull-up"
  },
  {
    "name": "Commando Pull Up",
    "category": "Sırt",
    "location": "home",
    "id": "commando-pull-up"
  },
  {
    "name": "Muscle Up",
    "category": "Sırt",
    "location": "home",
    "id": "muscle-up"
  },
  {
    "name": "Wall Handstand Hold",
    "category": "Omuz",
    "location": "home",
    "id": "wall-handstand-hold"
  },
  {
    "name": "Wall Handstand Push Up",
    "category": "Omuz",
    "location": "home",
    "id": "wall-handstand-push-up"
  },
  {
    "name": "Wall Walk",
    "category": "Omuz",
    "location": "home",
    "id": "wall-walk"
  },
  {
    "name": "Shoulder Taps",
    "category": "Omuz",
    "location": "home",
    "id": "shoulder-taps"
  },
  {
    "name": "Plank to Downward Dog",
    "category": "Omuz",
    "location": "home",
    "id": "plank-to-downward-dog"
  },
  {
    "name": "Arm Circles",
    "category": "Omuz",
    "location": "home",
    "id": "arm-circles"
  },
  {
    "name": "Bodyweight Squat (Air Squat)",
    "category": "Bacak",
    "location": "home",
    "id": "bodyweight-squat-air-squat"
  },
  {
    "name": "Sumo Squat",
    "category": "Bacak",
    "location": "home",
    "id": "sumo-squat"
  },
  {
    "name": "Jump Squat",
    "category": "Bacak",
    "location": "home",
    "id": "jump-squat"
  },
  {
    "name": "Pulse Squat",
    "category": "Bacak",
    "location": "home",
    "id": "pulse-squat"
  },
  {
    "name": "Pistol Squat",
    "category": "Bacak",
    "location": "home",
    "id": "pistol-squat"
  },
  {
    "name": "Shrimp Squat",
    "category": "Bacak",
    "location": "home",
    "id": "shrimp-squat"
  },
  {
    "name": "Cossack Squat",
    "category": "Bacak",
    "location": "home",
    "id": "cossack-squat"
  },
  {
    "name": "Skater Squat",
    "category": "Bacak",
    "location": "home",
    "id": "skater-squat"
  },
  {
    "name": "Forward Lunge",
    "category": "Bacak",
    "location": "home",
    "id": "forward-lunge"
  },
  {
    "name": "Side Lunge",
    "category": "Bacak",
    "location": "home",
    "id": "side-lunge"
  },
  {
    "name": "Curtsy Lunge",
    "category": "Bacak",
    "location": "home",
    "id": "curtsy-lunge"
  },
  {
    "name": "Jumping Lunge",
    "category": "Bacak",
    "location": "home",
    "id": "jumping-lunge"
  },
  {
    "name": "Single Leg Glute Bridge",
    "category": "Bacak",
    "location": "home",
    "id": "single-leg-glute-bridge"
  },
  {
    "name": "Glute Bridge March",
    "category": "Bacak",
    "location": "home",
    "id": "glute-bridge-march"
  },
  {
    "name": "Donkey Kicks",
    "category": "Bacak",
    "location": "home",
    "id": "donkey-kicks"
  },
  {
    "name": "Fire Hydrants",
    "category": "Bacak",
    "location": "home",
    "id": "fire-hydrants"
  },
  {
    "name": "Clamshells",
    "category": "Bacak",
    "location": "home",
    "id": "clamshells"
  },
  {
    "name": "Side Lying Leg Raise",
    "category": "Bacak",
    "location": "home",
    "id": "side-lying-leg-raise"
  },
  {
    "name": "Sit Up",
    "category": "Merkez",
    "location": "home",
    "id": "sit-up"
  },
  {
    "name": "V-Up",
    "category": "Merkez",
    "location": "home",
    "id": "v-up"
  },
  {
    "name": "Floor Leg Raise",
    "category": "Merkez",
    "location": "home",
    "id": "floor-leg-raise"
  },
  {
    "name": "Scissor Kicks",
    "category": "Merkez",
    "location": "home",
    "id": "scissor-kicks"
  },
  {
    "name": "Heel Touches",
    "category": "Merkez",
    "location": "home",
    "id": "heel-touches"
  },
  {
    "name": "Up-Down Plank (Commando Plank)",
    "category": "Merkez",
    "location": "home",
    "id": "up-down-plank-commando-plank"
  },
  {
    "name": "Plank Jacks",
    "category": "Merkez",
    "location": "home",
    "id": "plank-jacks"
  },
  {
    "name": "Plank Saw (Body Saw)",
    "category": "Merkez",
    "location": "home",
    "id": "plank-saw-body-saw"
  },
  {
    "name": "Cross Body Mountain Climber",
    "category": "Merkez",
    "location": "home",
    "id": "cross-body-mountain-climber"
  },
  {
    "name": "Reverse Plank",
    "category": "Merkez",
    "location": "home",
    "id": "reverse-plank"
  },
  {
    "name": "Copenhagen Plank",
    "category": "Merkez",
    "location": "home",
    "id": "copenhagen-plank"
  },
  {
    "name": "L-Sit",
    "category": "Merkez",
    "location": "home",
    "id": "l-sit"
  },
  {
    "name": "Hollow Body Rock",
    "category": "Merkez",
    "location": "home",
    "id": "hollow-body-rock"
  },
  {
    "name": "Arch Body Hold",
    "category": "Merkez",
    "location": "home",
    "id": "arch-body-hold"
  },
  {
    "name": "Toe Touches",
    "category": "Merkez",
    "location": "home",
    "id": "toe-touches"
  },
  {
    "name": "Penguin Crunch",
    "category": "Merkez",
    "location": "home",
    "id": "penguin-crunch"
  },
  {
    "name": "Stomach Vacuum",
    "category": "Merkez",
    "location": "home",
    "id": "stomach-vacuum"
  },
  {
    "name": "Burpee",
    "category": "Kardiyo / HIIT",
    "location": "home",
    "id": "burpee"
  },
  {
    "name": "Half Burpee",
    "category": "Kardiyo / HIIT",
    "location": "home",
    "id": "half-burpee"
  },
  {
    "name": "Jumping Jacks",
    "category": "Kardiyo / HIIT",
    "location": "home",
    "id": "jumping-jacks"
  },
  {
    "name": "High Knees",
    "category": "Kardiyo / HIIT",
    "location": "home",
    "id": "high-knees"
  },
  {
    "name": "Butt Kicks",
    "category": "Kardiyo / HIIT",
    "location": "home",
    "id": "butt-kicks"
  },
  {
    "name": "Skater Jumps",
    "category": "Kardiyo / HIIT",
    "location": "home",
    "id": "skater-jumps"
  },
  {
    "name": "Inchworm",
    "category": "Kardiyo / HIIT",
    "location": "home",
    "id": "inchworm"
  },
  {
    "name": "Bear Crawl",
    "category": "Kardiyo / HIIT",
    "location": "home",
    "id": "bear-crawl"
  },
  {
    "name": "Shadow Boxing",
    "category": "Kardiyo / HIIT",
    "location": "home",
    "id": "shadow-boxing"
  },
  {
    "name": "Spoto Press",
    "category": "Göğüs",
    "location": "gym",
    "id": "spoto-press"
  },
  {
    "name": "Pin Press",
    "category": "Göğüs",
    "location": "gym",
    "id": "pin-press"
  },
  {
    "name": "Guillotine Press",
    "category": "Göğüs",
    "location": "gym",
    "id": "guillotine-press"
  },
  {
    "name": "Svend Press",
    "category": "Göğüs",
    "location": "gym",
    "id": "svend-press"
  },
  {
    "name": "Cable Iron Cross",
    "category": "Göğüs",
    "location": "gym",
    "id": "cable-iron-cross"
  },
  {
    "name": "Deficit Deadlift",
    "category": "Sırt",
    "location": "gym",
    "id": "deficit-deadlift"
  },
  {
    "name": "Snatch Grip Deadlift",
    "category": "Sırt",
    "location": "gym",
    "id": "snatch-grip-deadlift"
  },
  {
    "name": "Trap Bar Deadlift",
    "category": "Sırt",
    "location": "gym",
    "id": "trap-bar-deadlift"
  },
  {
    "name": "Yates Row",
    "category": "Sırt",
    "location": "gym",
    "id": "yates-row"
  },
  {
    "name": "Kayak Row",
    "category": "Sırt",
    "location": "gym",
    "id": "kayak-row"
  },
  {
    "name": "Trap Bar Shrug",
    "category": "Sırt",
    "location": "gym",
    "id": "trap-bar-shrug"
  },
  {
    "name": "Behind the Back Barbell Shrug",
    "category": "Sırt",
    "location": "gym",
    "id": "behind-the-back-barbell-shrug"
  },
  {
    "name": "Push Press",
    "category": "Omuz",
    "location": "gym",
    "id": "push-press"
  },
  {
    "name": "Z-Press",
    "category": "Omuz",
    "location": "gym",
    "id": "z-press"
  },
  {
    "name": "Bradford Press",
    "category": "Omuz",
    "location": "gym",
    "id": "bradford-press"
  },
  {
    "name": "Lu Raise",
    "category": "Omuz",
    "location": "gym",
    "id": "lu-raise"
  },
  {
    "name": "Cuban Press",
    "category": "Omuz",
    "location": "gym",
    "id": "cuban-press"
  },
  {
    "name": "Dumbbell Front Raise",
    "category": "Omuz",
    "location": "gym",
    "id": "dumbbell-front-raise"
  },
  {
    "name": "Cable Front Raise",
    "category": "Omuz",
    "location": "gym",
    "id": "cable-front-raise"
  },
  {
    "name": "Cable External Rotation",
    "category": "Omuz",
    "location": "gym",
    "id": "cable-external-rotation"
  },
  {
    "name": "V-Squat Machine",
    "category": "Bacak",
    "location": "gym",
    "id": "v-squat-machine"
  },
  {
    "name": "Jefferson Deadlift",
    "category": "Bacak",
    "location": "gym",
    "id": "jefferson-deadlift"
  },
  {
    "name": "Pause Squat",
    "category": "Bacak",
    "location": "gym",
    "id": "pause-squat"
  },
  {
    "name": "Zercher Squat",
    "category": "Bacak",
    "location": "gym",
    "id": "zercher-squat"
  },
  {
    "name": "Deficit Reverse Lunge",
    "category": "Bacak",
    "location": "gym",
    "id": "deficit-reverse-lunge"
  },
  {
    "name": "Glute Kickback",
    "category": "Bacak",
    "location": "gym",
    "id": "glute-kickback"
  },
  {
    "name": "21s Bicep Curl",
    "category": "Kol",
    "location": "gym",
    "id": "21s-bicep-curl"
  },
  {
    "name": "Waiter Curl",
    "category": "Kol",
    "location": "gym",
    "id": "waiter-curl"
  },
  {
    "name": "Cheat Curl",
    "category": "Kol",
    "location": "gym",
    "id": "cheat-curl"
  },
  {
    "name": "Pinwheel Curl",
    "category": "Kol",
    "location": "gym",
    "id": "pinwheel-curl"
  },
  {
    "name": "Katana Triceps Extension",
    "category": "Kol",
    "location": "gym",
    "id": "katana-triceps-extension"
  },
  {
    "name": "California Press",
    "category": "Kol",
    "location": "gym",
    "id": "california-press"
  },
  {
    "name": "Behind the Back Barbell Wrist Curl",
    "category": "Kol",
    "location": "gym",
    "id": "behind-the-back-barbell-wrist-curl"
  },
  {
    "name": "Dumbbell Wrist Curl",
    "category": "Kol",
    "location": "gym",
    "id": "dumbbell-wrist-curl"
  },
  {
    "name": "Toes to Bar",
    "category": "Merkez",
    "location": "gym",
    "id": "toes-to-bar"
  },
  {
    "name": "Hanging Windshield Wipers",
    "category": "Merkez",
    "location": "gym",
    "id": "hanging-windshield-wipers"
  },
  {
    "name": "Landmine 180s",
    "category": "Merkez",
    "location": "gym",
    "id": "landmine-180s"
  },
  {
    "name": "GHD Sit Up",
    "category": "Merkez",
    "location": "gym",
    "id": "ghd-sit-up"
  },
  {
    "name": "Captain's Chair Leg Raise",
    "category": "Merkez",
    "location": "gym",
    "id": "captain-s-chair-leg-raise"
  }
];
export const NEW_EXERCISE_GUIDES: readonly ExerciseGuide[] = NEW_EXERCISE_CATALOG.map(item => ({
 id: item.id,
 name: item.name,
 category: item.category,
 muscles: item.category,
 equipment: item.location === "home" ? "Vücut ağırlığı / ev ekipmanı" : "Spor salonu ekipmanı",
 variant: item.location === "home" ? "Ev / Calisthenics" : "Spor salonu",
 aliases: [],
 cues: ["Hareketin tekniğini ve ekipmanını koçunla doğrula.", "Kontrollü tekrarlar yap; ağrıda hareketi bırak.", "Hareket özelindeki görsel ve teknik rehber hazırlanıyor."],
 sourceUrls: [],
 image: {src:"/exercises/diagrams/pending-exercise.svg",width:1200,height:600,alt:item.name+" için hareket görseli hazırlanıyor."},
 positionLabels: ["Başlangıç", "Bitiş"]
}));
export const getExerciseLocation = (id: string): ExerciseLocation | undefined =>
 NEW_EXERCISE_CATALOG.find(item => item.id === id)?.location;
