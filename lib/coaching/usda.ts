import "server-only";

const nutrientKeys: Record<number,string> = {
  1008:"calories",1003:"protein_g",1005:"carbs_g",1004:"fats_g",
  1079:"fiber_g",1087:"calcium_mg",1089:"iron_mg",1090:"magnesium_mg",
  1092:"potassium_mg",1093:"sodium_mg",1095:"zinc_mg",1106:"vitamin_a_ug",
  1162:"vitamin_c_mg",1114:"vitamin_d_ug",1109:"vitamin_e_mg",1185:"vitamin_k_ug",
  1178:"vitamin_b12_ug",1175:"vitamin_b6_mg",1177:"folate_ug"
};
export async function searchUsda(query:string) {
  const key=process.env.USDA_API_KEY;
  if(!key) throw new Error("USDA API is not configured");
  const response=await fetch("https://api.nal.usda.gov/fdc/v1/foods/search?api_key="+encodeURIComponent(key),{
    method:"POST",headers:{"Content-Type":"application/json"},
    body:JSON.stringify({query:query.trim(),pageSize:15,dataType:["Foundation","SR Legacy"]}),
    cache:"no-store",signal:AbortSignal.timeout(15000)
  });
  if(!response.ok) throw new Error("USDA request failed: "+response.status);
  const data=await response.json();
  return (data.foods ?? []).map((food:{fdcId:number;description:string;foodNutrients?:{nutrientId:number;value:number}[]})=>{
    const nutrients:Record<string,number>={};
    for(const n of food.foodNutrients ?? []) {
      const field=nutrientKeys[n.nutrientId];
      if(field && Number.isFinite(n.value) && n.value>=0) nutrients[field]=n.value;
    }
    return {source_id:"usda:"+food.fdcId,source_name:food.description,source_url:"https://fdc.nal.usda.gov/food-details/"+food.fdcId+"/nutrients",nutrients_per_100g:nutrients};
  });
}
