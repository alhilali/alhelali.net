import { getRequired, isMotionReduced } from './dom.util.js';
const LIGHT_WEIGHT = 250;
const HEAVY_WEIGHT = 900;
const RESUME_AFTER_MS = 1400;
const ACCENTS = ['#ff4a2b', '#1f6bff', '#0f9f78', '#e0246a'];
/** The animated name: letters near a moving light grow heavier and take on colour. */
export class NameWidget {
    root = document.documentElement;
    heading = getRequired('h1', HTMLHeadingElement);
    names = [...this.heading.querySelectorAll('.name')];
    weights = new WeakMap();
    light = { x: innerWidth * 0.2, y: innerHeight * 0.3 };
    target = { ...this.light };
    accentIndex = 0;
    lastPointerTime = -Infinity;
    isHovering = false;
    isVisible = true;
    isRunning = false;
    /** Attaches the listeners and starts the animation. */
    start() {
        this.names.forEach((name) => {
            name.addEventListener('click', () => this.nextAccent());
        });
        if (isMotionReduced()) {
            return;
        }
        const follow = (event) => this.follow(event);
        addEventListener('pointermove', follow, { passive: true });
        addEventListener('pointerdown', follow, { passive: true });
        this.root.addEventListener('pointerleave', () => {
            this.isHovering = false;
        });
        // No work while the name is scrolled out of view.
        new IntersectionObserver((entries) => {
            this.isVisible = entries.at(-1)?.isIntersecting ?? true;
            this.wake();
        }).observe(this.heading);
    }
    nextAccent() {
        this.accentIndex = (this.accentIndex + 1) % ACCENTS.length;
        this.root.style.setProperty('--accent', ACCENTS[this.accentIndex] ?? null);
    }
    follow(event) {
        this.target.x = event.clientX;
        this.target.y = event.clientY;
        this.isHovering = event.pointerType === 'mouse';
        this.lastPointerTime = performance.now();
    }
    wake() {
        if (this.isVisible && !this.isRunning) {
            this.isRunning = true;
            requestAnimationFrame((time) => this.draw(time));
        }
    }
    draw(time) {
        const name = this.names.find((item) => item.offsetWidth > 0);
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
        requestAnimationFrame((next) => this.draw(next));
    }
    /** Moves the light on its own, in a slow loop across the name. */
    drift(time, box) {
        const phase = time / 2000;
        this.target.x = box.left + box.width * (0.5 + 0.5 * Math.sin(phase));
        this.target.y = box.top + box.height * (0.5 + 0.38 * Math.sin(phase * 1.7));
    }
    drawWeights(name) {
        const face = [...name.querySelectorAll('.face .glyph')];
        const shade = [...name.querySelectorAll('.shade .glyph')];
        // Read every position first, then write, so the browser lays out once a frame.
        const goals = face.map((glyph) => this.getGoalWeight(glyph.getBoundingClientRect()));
        face.forEach((glyph, index) => {
            const current = this.weights.get(glyph) ?? LIGHT_WEIGHT;
            const next = current + ((goals[index] ?? LIGHT_WEIGHT) - current) * 0.14;
            const setting = `'wght' ${next.toFixed(1)}`;
            this.weights.set(glyph, next);
            glyph.style.fontVariationSettings = setting;
            shade[index]?.style.setProperty('font-variation-settings', setting);
        });
    }
    getGoalWeight(rect) {
        const reach = Math.max(innerWidth * 0.24, 130);
        const edge = Math.max(rect.left - this.light.x, 0, this.light.x - rect.right);
        const x = edge + Math.abs(rect.left + rect.width / 2 - this.light.x) * 0.5;
        const y = (rect.top + rect.height / 2 - this.light.y) * 0.8;
        return LIGHT_WEIGHT + (HEAVY_WEIGHT - LIGHT_WEIGHT) * Math.exp(-((Math.hypot(x, y) / reach) ** 2));
    }
    drawLight(name, box) {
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
