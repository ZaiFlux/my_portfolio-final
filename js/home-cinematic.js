/* One timeline drives the preloader, camera, typography, and hero reveal. */
(() => {
    const root = document.documentElement;
    const body = document.body;
    const stage = document.getElementById('page-stage');
    const heading = document.querySelector('.hero .my_job h1');
    const preloader = document.querySelector('.intro-preloader');
    const backdrop = document.querySelector('.page-backdrop');
    const portrait = document.querySelector('.hero .image-frame img');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const cursorLayer = heading?.querySelector('.shine-cursor');
    let shineTimer = 0;
    let shineEndTimer = 0;

    function stopShine() {
        clearTimeout(shineTimer);
        clearTimeout(shineEndTimer);
        shineTimer = 0;
        shineEndTimer = 0;
        heading?.classList.remove('is-shining');
    }

    function shine() {
        if (!heading || reduced.matches || document.hidden) return;
        stopShine();
        heading.style.setProperty('--shine-angle', (100 + Math.random() * 10).toFixed(1) + 'deg');
        heading.style.setProperty('--shine-duration', '4.6s');
        heading.style.setProperty('--shine-ease', 'cubic-bezier(.38, 0, .24, 1)');
        heading.style.setProperty('--shine-peak', (0.68 + Math.random() * 0.16).toFixed(2));
        void heading.offsetWidth;
        heading.classList.add('is-shining');
        shineEndTimer = setTimeout(() => heading.classList.remove('is-shining'), 4800);
        shineTimer = setTimeout(shine, 5000);
    }

    const clamp = x => Math.max(0, Math.min(1, x));
    const smooth = x => { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10); };
    const lerp = (a, b, t) => a + (b - a) * t;
    const pointBetween = (a, b, t) => ({
        x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t),
        z: lerp(a.z, b.z, t), rx: lerp(a.rx, b.rx, t), ry: lerp(a.ry, b.ry, t)
    });

    let frame = 0;
    let finished = false;
    let originalNodes = null;
    let letters = [];
    let beam = null;
    let started = false;

    function finish(naturalLanding = false) {
        if (finished) return;
        finished = true;
        cancelAnimationFrame(frame);
        if (heading && originalNodes) heading.replaceChildren(...originalNodes);
        if (stage) {
            stage.style.transform = '';
            stage.style.transformOrigin = '';
            stage.style.removeProperty('--hero-reveal');
            stage.style.removeProperty('--portrait-reveal');
        }
        if (backdrop) backdrop.style.transform = '';
        if (preloader) preloader.style.opacity = '';
        body.classList.remove('cinematic-active');
        root.classList.remove('cinematic-loading');
        body.style.perspectiveOrigin = '';
        window.removeEventListener('resize', finish);
        window.removeEventListener('keydown', skip);
        document.removeEventListener('pointerdown', skip);
        document.removeEventListener('cinematic:skip', finish);
        if (!reduced.matches && !document.hidden && (naturalLanding === true || !shineTimer)) shine();
    }

    function skip(event) {
        if (event.type === 'keydown' && event.key !== 'Escape' && event.key !== 'Tab') return;
        finish();
    }

    function prepareLetters() {
        originalNodes = [...heading.childNodes];
        const label = heading.dataset.text || 'Aspiring Cloud Engineer';
        const fragment = document.createDocumentFragment();
        letters = [];
        label.split(' ').forEach((word, wordIndex) => {
            if (wordIndex) fragment.append(document.createTextNode(' '));
            const wordSpan = document.createElement('span');
            wordSpan.className = 'cinematic-word';
            wordSpan.setAttribute('aria-hidden', 'true');
            for (const character of word) {
                const letter = document.createElement('span');
                letter.className = 'cinematic-letter';
                letter.textContent = character;
                wordSpan.append(letter);
                letters.push({ el: letter });
            }
            fragment.append(wordSpan);
        });
        if (cursorLayer) fragment.append(cursorLayer);
        beam = document.createElement('span');
        beam.className = 'cinematic-beam';
        beam.setAttribute('aria-hidden', 'true');
        fragment.append(beam);
        heading.setAttribute('aria-label', label);
        heading.replaceChildren(fragment);
    }

    function start() {
        if (finished || started) return;
        if (!root.classList.contains('cinematic-loading') || reduced.matches ||
            !stage || !heading || !preloader || document.hidden) {
            finish();
            return;
        }
        started = true;
        try {
            prepareLetters();
            const stageRect = stage.getBoundingClientRect();
            const zoom = parseFloat(getComputedStyle(root).zoom) || 1;
            const localPoint = rect => ({
                x: (rect.left + rect.width / 2 - stageRect.left) / zoom,
                y: (rect.top + rect.height / 2 - stageRect.top) / zoom
            });
            for (const letter of letters) letter.point = localPoint(letter.el.getBoundingClientRect());
            const headingRect = heading.getBoundingClientRect();
            const headingOrigin = {
                x: (headingRect.left - stageRect.left) / zoom,
                y: (headingRect.top - stageRect.top) / zoom
            };
            const portraitPoint = localPoint((portrait || heading).getBoundingClientRect());
            const center = {
                x: (innerWidth / 2 - stageRect.left) / zoom,
                y: (innerHeight / 2 - stageRect.top) / zoom,
                z: 0, rx: 0, ry: 0
            };
            const mobile = innerWidth <= 768;
            const deep = mobile ? 500 : 850;
            const first = letters[0].point;
            const last = letters[letters.length - 1].point;
            const entrance = { ...first, z: deep, rx: 3, ry: 5 };
            const portraitFocus = { ...portraitPoint, z: mobile ? 390 : 640, rx: 7, ry: -8 };
            body.classList.add('cinematic-active');
            window.addEventListener('resize', finish);
            window.addEventListener('keydown', skip);
            document.addEventListener('pointerdown', skip);
            document.addEventListener('cinematic:skip', finish);
            let startTime = null;
            let revealed = false;
            let lettersSettled = false;

            const tick = now => {
                if (finished) return;
                if (startTime === null) startTime = now;
                const elapsed = Math.max(0, now - startTime - 900);
                const revealStart = 850;
                const revealEnd = 4350;
                const reveal = smooth((elapsed - revealStart) / (revealEnd - revealStart));
                const heroReveal = smooth((elapsed - revealEnd) / 3000);
                let camera;

                if (elapsed < revealStart) {
                    camera = { ...entrance, z: lerp(deep * .82, deep, smooth(elapsed / revealStart)) };
                } else if (elapsed < revealEnd) {
                    const position = clamp((reveal * letters.length - .5) / (letters.length - 1)) * (letters.length - 1);
                    const index = Math.min(letters.length - 2, Math.floor(position));
                    const a = letters[index].point;
                    const b = letters[index + 1].point;
                    const focus = pointBetween(
                        { ...a, z: deep, rx: 3, ry: 5 },
                        { ...b, z: deep, rx: 3, ry: 5 },
                        position - index
                    );
                    camera = focus;
                } else if (elapsed < 5350) {
                    camera = pointBetween({ ...last, z: deep, rx: 3, ry: 5 },
                        portraitFocus, smooth((elapsed - revealEnd) / 1000));
                } else {
                    camera = pointBetween(portraitFocus, center, smooth((elapsed - 5350) / 1300));
                }

                if (!lettersSettled) {
                    const lightPosition = reveal * letters.length;
                    const lightFade = 1 - smooth((elapsed - revealEnd) / 500);
                    letters.forEach((letter, index) => {
                        const amount = smooth(lightPosition - index);
                        const light = amount * Math.exp(-Math.abs(lightPosition - index - .5) * .9) * lightFade;
                        letter.el.style.opacity = amount.toFixed(3);
                        letter.el.style.transform = amount >= 1 ? 'none' :
                            `translate3d(0, ${((1 - amount) * 3).toFixed(2)}px, 0)`;
                        letter.el.style.color = light > .01 ?
                            `rgb(${Math.round(17 + 75 * light)}, ${Math.round(24 + 112 * light)}, ${Math.round(39 + 166 * light)})` : '';
                        letter.el.style.textShadow = light > .01 ?
                            `0 0 ${(light * 9).toFixed(1)}px rgba(126, 174, 240, ${(light * .42).toFixed(2)})` : '';
                    });
                    if (elapsed >= revealEnd + 500) lettersSettled = true;
                }
                if (beam) {
                    beam.style.opacity = (Math.sin(Math.PI * reveal) * .65).toFixed(3);
                    beam.style.transform = `translate3d(${(camera.x - headingOrigin.x).toFixed(2)}px, ${(camera.y - headingOrigin.y).toFixed(2)}px, 0) translate(-50%, -50%) skewX(-12deg)`;
                }
                stage.style.transformOrigin = `${camera.x.toFixed(2)}px ${camera.y.toFixed(2)}px 0`;
                stage.style.transform = `translate3d(${(center.x - camera.x).toFixed(2)}px, ${(center.y - camera.y).toFixed(2)}px, ${camera.z.toFixed(2)}px) rotateX(${camera.rx.toFixed(3)}deg) rotateY(${camera.ry.toFixed(3)}deg)`;
                stage.style.setProperty('--hero-reveal', heroReveal.toFixed(3));
                stage.style.setProperty('--portrait-reveal', smooth((elapsed - revealEnd) / 1000).toFixed(3));
                preloader.style.opacity = (1 - smooth((elapsed - 100) / 500)).toFixed(3);
                if (backdrop) {
                    const drift = Math.sin(Math.PI * clamp(elapsed / 7350));
                    backdrop.style.transform = `translate3d(${(-8 * drift).toFixed(2)}px, ${(5 * drift).toFixed(2)}px, 0) scale(${(1 + .015 * drift).toFixed(4)})`;
                }
                if (!revealed && elapsed >= 5600) {
                    revealed = true;
                    shine();
                }
                if (elapsed >= 7350) { finish(); return; }
                frame = requestAnimationFrame(tick);
            };
            frame = requestAnimationFrame(tick);
        } catch (error) {
            console.warn('Portfolio entrance could not start.', error);
            finish();
        }
    }

    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            stopShine();
            if (started && !finished) finish();
        } else if (finished || !root.classList.contains('cinematic-loading')) {
            shine();
        }
    });
    reduced.addEventListener?.('change', () => {
        if (reduced.matches) { stopShine(); finish(); }
    });

    // Keep the existing desktop reflection responsive to the pointer.
    if (heading && cursorLayer && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
        let targetX = -400, targetY = -400, x = -400, y = -400, pointerFrame = 0, active = false;
        const render = () => {
            x += (targetX - x) * .14;
            y += (targetY - y) * .14;
            cursorLayer.style.backgroundPosition = `${x.toFixed(1)}px ${y.toFixed(1)}px`;
            pointerFrame = active || Math.abs(targetX - x) + Math.abs(targetY - y) > 1 ?
                requestAnimationFrame(render) : 0;
        };
        const schedule = () => { if (!pointerFrame) pointerFrame = requestAnimationFrame(render); };
        document.addEventListener('pointermove', event => {
            if (body.classList.contains('cinematic-active') || reduced.matches || event.pointerType === 'touch') return;
            const rect = heading.getBoundingClientRect();
            const pad = 90;
            const near = event.clientX >= rect.left - pad && event.clientX <= rect.right + pad &&
                event.clientY >= rect.top - pad && event.clientY <= rect.bottom + pad;
            if (!near) {
                if (active) { active = false; cursorLayer.classList.remove('is-active'); schedule(); }
                return;
            }
            const zoom = parseFloat(getComputedStyle(root).zoom) || 1;
            targetX = (event.clientX - rect.left) / zoom - 130;
            targetY = (event.clientY - rect.top) / zoom - 130;
            if (!active) { x = targetX; y = targetY; active = true; cursorLayer.classList.add('is-active'); }
            schedule();
        }, { passive: true });
        document.addEventListener('pointerleave', () => {
            active = false;
            cursorLayer.classList.remove('is-active');
        });
    }

    if (!root.classList.contains('cinematic-loading')) { finish(); return; }
    // Bound the wait so an unavailable font or image never blocks the homepage.
    const ready = Promise.all([
        document.fonts?.ready?.catch(() => {}) || Promise.resolve(),
        portrait?.decode?.().catch(() => {}) || Promise.resolve()
    ]);
    Promise.race([ready, new Promise(resolve => setTimeout(resolve, 700))]).then(start);
})();
