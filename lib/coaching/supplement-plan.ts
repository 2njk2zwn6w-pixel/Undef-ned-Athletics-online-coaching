export type SupplementItem = {
 id:string; coach_id:string; athlete_id:string; name:string; usage_text:string; timing:string; notes:string;
 starts_on:string; ends_on:string|null; is_active:boolean; created_at:string;
};
export type SupplementDraft = Pick<SupplementItem,"name"|"usage_text"|"timing"|"notes"|"starts_on"|"ends_on">;
export function supplementDate(date = new Date()): string {
 const parts = new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Istanbul",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(date);
 const get=(kind:string)=>parts.find(p=>p.type===kind)?.value ?? "";
 return [get("year"),get("month"),get("day")].join("-");
}
export function isScheduled(item:Pick<SupplementItem,"starts_on"|"ends_on"|"is_active">, day:string):boolean {
 return item.is_active && item.starts_on<=day && (!item.ends_on || item.ends_on>=day);
}
export function validSupplementDraft(draft: SupplementDraft):boolean {
 return draft.name.trim().length>0 && draft.name.trim().length<=120 && draft.usage_text.trim().length>0 && draft.usage_text.trim().length<=160 &&
 draft.timing.trim().length>0 && draft.timing.trim().length<=120 && draft.notes.length<=1000 &&
 /^\d{4}-\d{2}-\d{2}$/.test(draft.starts_on) && (!draft.ends_on || (/^\d{4}-\d{2}-\d{2}$/.test(draft.ends_on) && draft.ends_on>=draft.starts_on));
}
export function normalizeSupplementDraft(draft:SupplementDraft):SupplementDraft {
 return {...draft,name:draft.name.trim(),usage_text:draft.usage_text.trim(),timing:draft.timing.trim(),notes:draft.notes.trim(),ends_on:draft.ends_on||null};
}
