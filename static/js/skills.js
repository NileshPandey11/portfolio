(function () {
    const map = document.getElementById('skMap');
    if (!map) return;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const nodes = Array.from(map.querySelectorAll('.sk-node'));
    const arrowLayer = document.getElementById('skArrows');
    const hint = document.getElementById('skHint');
    const SVG_NS = 'http://www.w3.org/2000/svg';

    // Canvas used by the arrow layer, and the cloud in the middle of it
    const W = 1200, H = 800;
    const CX = 600, CY = 400, RX = 172, RY = 94;
    const ICON_RADIUS = 42;

    const arrows = [];
    const IDLE_HINT = hint ? hint.textContent : '';

    function makePath(d, cls, index, withLength) {
        const p = document.createElementNS(SVG_NS, 'path');
        p.setAttribute('d', d);
        p.setAttribute('class', cls);
        if (withLength) p.setAttribute('pathLength', '1');
        p.style.setProperty('--i', index);
        return p;
    }

    // Draws one curved arrow from the cloud to each node's icon
    function buildArrows() {
        nodes.forEach(function (node, i) {
            const x = parseFloat(node.style.getPropertyValue('--x')) / 100 * W;
            const y = parseFloat(node.style.getPropertyValue('--y')) / 100 * H;
            const dx = x - CX;
            const dy = y - CY;
            const len = Math.hypot(dx, dy);
            const ux = dx / len;
            const uy = dy / len;

            // Start on the edge of the cloud, finish just short of the icon
            const t = 1 / Math.sqrt(Math.pow(ux / RX, 2) + Math.pow(uy / RY, 2));
            const sx = CX + ux * (t + 8);
            const sy = CY + uy * (t + 8);
            const ex = x - ux * (ICON_RADIUS + 14);
            const ey = y - uy * (ICON_RADIUS + 14);

            // A gentle bend, alternating direction, plus a little hand-drawn jitter
            const bend = (i % 2 ? 1 : -1) * len * 0.14;
            const mx = (sx + ex) / 2 - uy * bend + (Math.random() - 0.5) * 6;
            const my = (sy + ey) / 2 + ux * bend + (Math.random() - 0.5) * 6;
            const d = 'M' + sx.toFixed(1) + ' ' + sy.toFixed(1) +
                      ' Q' + mx.toFixed(1) + ' ' + my.toFixed(1) +
                      ' ' + ex.toFixed(1) + ' ' + ey.toFixed(1);

            // Arrowhead: two short strokes along the end direction
            let tx = ex - mx;
            let ty = ey - my;
            const tl = Math.hypot(tx, ty) || 1;
            tx /= tl;
            ty /= tl;
            const head = 15;
            const a1 = Math.atan2(ty, tx) + Math.PI - 0.5;
            const a2 = Math.atan2(ty, tx) + Math.PI + 0.5;
            const hd = 'M' + (ex + Math.cos(a1) * head).toFixed(1) + ' ' + (ey + Math.sin(a1) * head).toFixed(1) +
                       ' L' + ex.toFixed(1) + ' ' + ey.toFixed(1) +
                       ' L' + (ex + Math.cos(a2) * head).toFixed(1) + ' ' + (ey + Math.sin(a2) * head).toFixed(1);

            const flow = makePath(d, 'sk-flow', i, false);
            arrowLayer.appendChild(makePath(d, 'sk-arrow', i, true));
            arrowLayer.appendChild(makePath(hd, 'sk-head', i, true));
            arrowLayer.appendChild(flow);
            arrows.push(flow);
        });
    }

    // Number the chips so they can pop in one after another
    function numberChips() {
        nodes.forEach(function (node) {
            node.querySelectorAll('.sk-chips li').forEach(function (li, k) {
                li.style.setProperty('--k', k);
            });
        });
    }

    /* ---------- Highlighting a branch ---------- */

    let active = -1;
    let hintTimer = null;

    function setHint(text) {
        if (!hint) return;
        hint.classList.add('is-swapping');
        clearTimeout(hintTimer);
        hintTimer = setTimeout(function () {
            hint.textContent = text;
            hint.classList.remove('is-swapping');
        }, 180);
    }

    function setActive(index) {
        if (index === active) return;
        active = index;

        map.classList.toggle('has-active', index > -1);
        nodes.forEach(function (node, i) {
            node.classList.toggle('is-active', i === index);
        });
        arrows.forEach(function (flow, i) {
            flow.classList.toggle('is-active', i === index);
        });

        if (index > -1) {
            setHint(nodes[index].querySelector('h3').textContent);
        } else {
            setHint(IDLE_HINT);
        }
    }

    nodes.forEach(function (node, i) {
        node.addEventListener('pointerenter', function (e) {
            if (e.pointerType !== 'touch') setActive(i);
        });
        node.addEventListener('pointerleave', function (e) {
            if (e.pointerType !== 'touch') setActive(-1);
        });
        node.addEventListener('focusin', function () { setActive(i); });
        node.addEventListener('focusout', function () { setActive(-1); });

        // Touch: tap a branch to light it up, tap again to let go
        node.addEventListener('click', function (e) {
            if (e.pointerType === 'touch' || window.matchMedia('(hover: none)').matches) {
                setActive(active === i ? -1 : i);
            }
        });
    });

    /* ---------- Entrance ---------- */

    function enter() { map.classList.add('in'); }

    if (reduceMotion) {
        enter();
    } else {
        const io = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    enter();
                    io.disconnect();
                }
            });
        }, { threshold: 0.2 });
        io.observe(map);
    }

    /* ---------- Hand-drawn "boil": the lines wobble slightly, like a sketch animation ---------- */

    if (!reduceMotion) {
        const turbs = Array.from(document.querySelectorAll('.sk-turb'));
        const seeds = [1, 4, 7];
        let step = 0;
        let visible = false;

        new IntersectionObserver(function (entries) {
            visible = entries[0].isIntersecting;
        }).observe(map);

        setInterval(function () {
            if (!visible || document.hidden) return;
            step = (step + 1) % seeds.length;
            turbs.forEach(function (t) { t.setAttribute('seed', seeds[step]); });
        }, 220);
    }

    buildArrows();
    numberChips();
})();