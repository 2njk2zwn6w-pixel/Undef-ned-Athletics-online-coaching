"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import { EXERCISE_GUIDES, normalizeExerciseAlias, type ExerciseGuide } from "@/lib/coaching/exercise-guides";

type CatalogState={guides:readonly ExerciseGuide[];byName:ReadonlyMap<string,ExerciseGuide>;extendedCount:number};
function buildCatalog(extras:readonly ExerciseGuide[]):CatalogState{
  const guides=[...EXERCISE_GUIDES,...extras];
  const byName=new Map<string,ExerciseGuide>();
  for(const guide of guides){
    for(const value of [guide.name,...guide.aliases]){
      const key=normalizeExerciseAlias(value);
      if(!byName.has(key))byName.set(key,guide);
    }
  }
  return {guides,byName,extendedCount:extras.length};
}
const DEFAULT=buildCatalog([]);
const Context=createContext<CatalogState>(DEFAULT);

export function ExerciseCatalogProvider({additional,children}:{additional:readonly ExerciseGuide[];children:ReactNode}){
  const value=useMemo(()=>buildCatalog(additional),[additional]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useExerciseCatalog(){return useContext(Context);}
export function useExerciseGuideLookup(){
  const {byName}=useExerciseCatalog();
  return (name:string):ExerciseGuide|undefined=>byName.get(normalizeExerciseAlias(name));
}
