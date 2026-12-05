export type PasswordAssessment = { valid: boolean; message: string };

/**
 * Client-side guidance only. Supabase Auth must enforce server-side password policy.
 * Do not claim leaked-password screening on Free plan.
 */
export function assessPassword(password: string): PasswordAssessment {
  if (password.length < 12) return { valid: false, message: "Şifren en az 12 karakter olmalı." };
  if (!/[a-z]/.test(password) || !/[A-Z]/.test(password))
    return { valid: false, message: "En az bir büyük ve bir küçük harf kullan." };
  if (!/[0-9]/.test(password))
    return { valid: false, message: "En az bir rakam kullan." };
  if (!/[^A-Za-z0-9\s]/.test(password))
    return { valid: false, message: "En az bir özel karakter kullan." };
  if (/\s/.test(password))
    return { valid: false, message: "Şifrende boşluk kullanma." };
  return { valid: true, message: "" };
}
