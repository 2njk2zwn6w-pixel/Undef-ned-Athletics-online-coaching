export type Language = 'tr' | 'en';
export const LANGUAGE_KEY = 'undefined-coaching.staging.language.v1';
export function readLanguage(value: unknown): Language {
 return value === 'en' ? 'en' : 'tr';
}
export function copy(language: Language, turkish: string, english: string): string {
 return language === 'en' ? english : turkish;
}
export function speechLocale(language: Language): 'tr-TR' | 'en-US' {
 return language === 'en' ? 'en-US' : 'tr-TR';
}
