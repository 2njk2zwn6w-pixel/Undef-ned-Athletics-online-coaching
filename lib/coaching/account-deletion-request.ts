export const DELETION_CONFIRMATION = "HESABIMI SİL";
export type DeletionStatus = "pending" | "processing" | "completed" | "declined";
export type DeletionRequest = { id: string; status: DeletionStatus; requested_at: string };
export type RequestLoadState = "loading" | "ready" | "error";
export function hasOpenDeletionRequest(request: DeletionRequest | null): boolean {
  return request?.status === "pending" || request?.status === "processing";
}
export function canSubmitDeletionRequest(load: RequestLoadState, busy: boolean, confirmation: string, request: DeletionRequest | null): boolean {
  return load === "ready" && !busy && confirmation === DELETION_CONFIRMATION && !hasOpenDeletionRequest(request);
}
export function deletionStatusLabel(status: DeletionStatus): string {
  return {pending:"Bekliyor",processing:"İşleniyor",completed:"Tamamlandı",declined:"Reddedildi"}[status];
}
