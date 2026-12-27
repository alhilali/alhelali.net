import { getRequired, isMotionReduced } from './dom.util.js';

interface IPoint {
    x: number;
    y: number;
}

const LIGHT_WEIGHT = 250;
const HEAVY_WEIGHT = 900;
const RESUME_AFTER_MS = 1400;
const ACCENTS = ['#ff4a2b', '#1f6bff', '#0f9f78', '#e0246a'];

/** The animated name: letters near a moving light grow heavier and take on colour. */
export class NameWidget {
    private readonly root = document.documentElement;
    private readonly heading = getRequired('h1', HTMLHeadingElement);
    private readonly names = [...this.heading.querySelectorAll<HTMLButtonElement>('.name')];
    private readonly weights = new WeakMap<HTMLElement, number>();
    private readonly light: IPoint = { x: innerWidth * 0.2, y: innerHeight * 0.3 };
    private readonly target: IPoint = { ...this.light };
    private accentIndex = 0;
    private lastPointerTime = -Infinity;
    private isHovering = false;
    private isVisible = true;
    private isRunning = false;

    /** Attaches the listeners and starts the animation. */
    public start(): void {
        this.names.forEach((name): void => {
            name.addEventListener('click', (): void => this.nextAccent());
        });

        if (isMotionReduced()) {
            return;
        }

        const follow = (event: PointerEvent): void => this.follow(event);
        addEventListener('pointermove', follow, { passive: true });
        addEventListener('pointerdown', follow, { passive: true });
        this.root.addEventListener('pointerleave', (): void => {
            this.isHovering = false;
        });

        // No work while the name is scrolled out of view.
        new IntersectionObserver((entries): void => {
            this.isVisible = entries.at(-1)?.isIntersecting ?? true;
            this.wake();
        }).observe(this.heading);
    }

    private nextAccent(): void {
        this.accentIndex = (this.accentIndex + 1) % ACCENTS.length;
        this.root.style.setProperty('--accent', ACCENTS[this.accentIndex] ?? null);
    }

    private follow(event: PointerEvent): void {
        this.target.x = event.clientX;
        this.target.y = event.clientY;
        this.isHovering = event.pointerType === 'mouse';
        this.lastPointerTime = performance.now();
    }

    private wake(): void {
        if (this.isVisible && !this.isRunning) {
            this.isRunning = true;
            requestAnimationFrame((time): void => this.draw(time));
        }
    }

    private draw(time: number): void {
        const name = this.names.find((item): boolean => item.offsetWidth > 0);

        if (!name || !this.isVisible) {
            this.isRunning = false;
            return;
        }

        const box = name.getBoundingClientRect();

        if (!this.isHovering && time - this.lastPointerTime > RESUME_AFTER_MS) {
            this.drift(time, box);
        }

        this.light.x += (this.target.x - this.light.x) * 0.09;
        this.light.y += (this.target.y - this.light.y) * 0.09;
        this.drawWeights(name);
        this.drawLight(name, box);
        requestAnimationFrame((next): void => this.draw(next));
    }

    /** Moves the light on its own, in a slow loop across the name. */
    private drift(time: number, box: DOMRect): void {
        const phase = time / 2000;
        this.target.x = box.left + box.width * (0.5 + 0.5 * Math.sin(phase));
        this.target.y = box.top + box.height * (0.5 + 0.38 * Math.sin(phase * 1.7));
    }

    private drawWeights(name: HTMLElement): void {
        const face = [...name.querySelectorAll<HTMLElement>('.face .glyph')];
        const shade = [...name.querySelectorAll<HTMLElement>('.shade .glyph')];
        // Read every position first, then write, so the browser lays out once a frame.
        const goals = face.map((glyph): number => this.getGoalWeight(glyph.getBoundingClientRect()));

        face.forEach((glyph, index): void => {
            const current = this.weights.get(glyph) ?? LIGHT_WEIGHT;
            const next = current + ((goals[index] ?? LIGHT_WEIGHT) - current) * 0.14;
            const setting = `'wght' ${next.toFixed(1)}`;
            this.weights.set(glyph, next);
            glyph.style.fontVariationSettings = setting;
            shade[index]?.style.setProperty('font-variation-settings', setting);
        });
    }

    private getGoalWeight(rect: DOMRect): number {
        const reach = Math.max(innerWidth * 0.24, 130);
        const edge = Math.max(rect.left - this.light.x, 0, this.light.x - rect.right);
        const x = edge + Math.abs(rect.left + rect.width / 2 - this.light.x) * 0.5;
        const y = (rect.top + rect.height / 2 - this.light.y) * 0.8;

        return LIGHT_WEIGHT + (HEAVY_WEIGHT - LIGHT_WEIGHT) * Math.exp(-((Math.hypot(x, y) / reach) ** 2));
    }

    private drawLight(name: HTMLElement, box: DOMRect): void {
        const depth = Math.min(innerWidth * 0.012, 14);
        const awayX = (box.left + box.width / 2 - this.light.x) / box.width;
        const awayY = (box.top + box.height / 2 - this.light.y) / box.height;

        name.style.setProperty('--light-x', `${this.light.x - box.left}px`);
        name.style.setProperty('--light-y', `${this.light.y - box.top}px`);
        // The shadow falls away from the light.
        name.style.setProperty('--shadow-x', `${awayX * depth * 2}px`);
        name.style.setProperty('--shadow-y', `${depth * 0.7 + awayY * depth * 0.5}px`);
        this.root.style.setProperty('--glow-x', `${this.light.x}px`);
        this.root.style.setProperty('--glow-y', `${this.light.y}px`);
    }
}
