import { getLang, getRequired, isMotionReduced, savePreference } from './dom.util.js';
import { NameWidget } from './name.widget.js';

const root = document.documentElement;

/** Applies a page change with a cross-fade where the browser supports it. */
function transition(update: () => void): void {
    if ('startViewTransition' in document && !isMotionReduced()) {
        document.startViewTransition(update);
    } else {
        update();
    }
}

/** Keeps the browser's own bars the colour of the page. */
function syncThemeColor(): void {
    const background = getComputedStyle(document.body).backgroundColor;
    getRequired('meta[name="theme-color"]', HTMLMetaElement).content = background;
}

function toggleTheme(): void {
    const theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    savePreference('theme', theme);
    transition((): void => {
        root.dataset.theme = theme;
        syncThemeColor();
    });
}

function toggleLang(): void {
    const lang = getLang() === 'ar' ? 'en' : 'ar';
    savePreference('lang', lang);
    transition((): void => {
        root.lang = lang;
        root.dir = lang === 'ar' ? 'rtl' : 'ltr';
    });
}

new NameWidget().start();
syncThemeColor();
getRequired('#theme', HTMLButtonElement).addEventListener('click', toggleTheme);
getRequired('#lang', HTMLButtonElement).addEventListener('click', toggleLang);
getRequired('#current-year', HTMLSpanElement).textContent = String(new Date().getFullYear());
