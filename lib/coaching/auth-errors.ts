/** User-facing explanations for known Supabase Auth errors. Never include credentials. */
export function explainAuthError(error: { code?: string; message?: string } | null | undefined): string {
  const code = error?.code ?? "";
  const message = error?.message ?? "";
  if (code === "email_address_not_authorized") {
    return "Bu e-posta adresine henüz doğrulama e-postası gönderilemiyor. Uygulama yöneticisinin Supabase özel SMTP ayarlarını tamamlaması gerekiyor.";
  }
  if (code === "over_email_send_rate_limit" || code === "over_request_rate_limit" || code === "over_email_send_rate_limit") {
    return "E-posta gönderim sınırına ulaşıldı. Daha sonra tekrar dene; sorun sürerse uygulama yöneticisine bildir.";
  }
  if (code === "email_not_confirmed") {
    return "E-posta adresin henüz doğrulanmamış. Gelen kutunu ve Spam klasörünü kontrol et veya doğrulama e-postasını tekrar iste.";
  }
  if (code === "invalid_credentials") {
    return "E-posta veya şifre hatalı. Bilgilerini kontrol et ya da şifreni sıfırla.";
  }
  if (code === "signup_disabled") {
    return "Yeni hesap oluşturma şu anda kapalı. Uygulama yöneticisiyle iletişime geç.";
  }
  if (code === "same_password") {
    return "Yeni şifre önceki şifrenle aynı olamaz. Farklı bir şifre belirle.";
  }
  if (/email rate limit exceeded/i.test(message)) {
    return "E-posta gönderim sınırına ulaşıldı. Daha sonra tekrar dene.";
  }
  if (/email address not authorized/i.test(message)) {
    return "Bu adrese e-posta gönderimi yetkili değil. Uygulama yöneticisinin özel SMTP ayarlarını yapması gerekiyor.";
  }
  return message || "İşlem tamamlanamadı. Lütfen tekrar dene.";
}
