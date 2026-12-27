export type Lang = 'en' | 'ar';

/** Finds an element that the page cannot work without. */
export function getRequired<T extends Element>(selector: string, type: new () => T): T {
    const element = document.querySelector(selector);

    if (!(element instanceof type)) {
        throw new Error(`Missing element: ${selector}`);
    }

    return element;
}

/** Returns the language the page is currently shown in. */
export function getLang(): Lang {
    return document.documentElement.lang === 'ar' ? 'ar' : 'en';
}

/** Whether the visitor asked their system for less motion. */
export function isMotionReduced(): boolean {
    return matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Saves a preference, ignoring browsers that block storage. */
export function savePreference(key: string, value: string): void {
    try {
        localStorage.setItem(key, value);
    } catch {
        // Storage is blocked: the choice simply lasts for this visit.
    }
}
