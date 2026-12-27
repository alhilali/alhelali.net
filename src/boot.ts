/**
 * Runs as a blocking classic script in <head>, before first paint, so the saved
 * theme and language never flash. Keep this file free of imports and exports.
 */
{
    const root: HTMLElement = document.documentElement;

    const read = (key: string): string | null => {
        try {
            return localStorage.getItem(key);
        } catch {
            return null;
        }
    };

    const savedTheme = read('theme');
    const isSystemDark = matchMedia('(prefers-color-scheme: dark)').matches;
    root.dataset.theme = savedTheme === 'dark' || savedTheme === 'light'
        ? savedTheme
        : isSystemDark ? 'dark' : 'light';

    const savedLang = read('lang');
    const isArabicBrowser = navigator.language.toLowerCase().startsWith('ar');
    const isArabic = savedLang === 'ar' || (savedLang !== 'en' && isArabicBrowser);
    root.lang = isArabic ? 'ar' : 'en';
    root.dir = isArabic ? 'rtl' : 'ltr';
}
