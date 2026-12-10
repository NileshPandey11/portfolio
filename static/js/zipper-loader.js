(function () {
    'use strict';

    var root = document.getElementById('zipLoader');
    if (!root) return;

    var html = document.documentElement;
    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* ---------- Settings ---------- */

    var SHOW_ONCE_PER_SESSION = false; // set to true to skip the loader on repeat visits
    var MIN_SHOW_MS = 1200;            // the closed zipper stays at least this long
    var MAX_WAIT_MS = 6000;            // never wait longer than this for the page
    var UNZIP_MS = 2800;               // how long the pull takes to travel down
    var FALL_MS = 1100;                // how long the curtains take to fall away
    var FALL_STARTS_AT = 0.86;         // share of the unzip after which the curtains drop

    var COLOR = {
        lining: '#0B1716',
        tape: '#0A1514',
        stitch: 'rgba(164, 202, 198, 0.55)',
        tooth: '#A4CAC6',
        toothEdge: 'rgba(10, 21, 20, 0.85)'
    };

    /* ---------- Finish helpers ---------- */

    function finish() {
        if (root.parentNode) root.parentNode.removeChild(root);
        html.classList.remove('is-loading', 'zip-lock');
        document.dispatchEvent(new CustomEvent('zipper:done'));
    }

    try {
        if (SHOW_ONCE_PER_SESSION) {
            if (sessionStorage.getItem('zipShown')) { finish(); return; }
            sessionStorage.setItem('zipShown', '1');
        }
    } catch (e) { /* storage may be blocked; ignore */ }

    if (reduceMotion) {
        root.style.transition = 'opacity 0.4s ease';
        window.addEventListener('load', function () {
            html.classList.remove('is-loading');
            root.style.opacity = '0';
            setTimeout(finish, 450);
        });
        if (document.readyState === 'complete') window.dispatchEvent(new Event('load'));
        return;
    }

    /* ---------- Canvas ---------- */

    var canvas = document.createElement('canvas');
    canvas.style.cssText = 'display:block;width:100%;height:100%';
    root.appendChild(canvas);
    var ctx = canvas.getContext('2d');

    var W, H, cx, dpr, unit, sp, tapeW, pattern;
    var MARGIN = 140;

    function makePattern() {
        var size = 160;
        var tile = document.createElement('canvas');
        tile.width = tile.height = Math.round(size * dpr);
        var g = tile.getContext('2d');
        g.scale(dpr, dpr);

        g.fillStyle = '#142927';
        g.fillRect(0, 0, size, size);

        // Twill weave: fine diagonal threads
        g.lineWidth = 1;
        for (var i = -size; i < size * 2; i += 4) {
            g.strokeStyle = (i / 4) % 2 ? 'rgba(164, 202, 198, 0.055)' : 'rgba(0, 0, 0, 0.17)';
            g.beginPath();
            g.moveTo(i, 0);
            g.lineTo(i + size, size);
            g.stroke();
        }

        // Fibre specks
        for (var n = 0; n < 900; n++) {
            g.fillStyle = Math.random() < 0.5 ? 'rgba(164, 202, 198, 0.07)' : 'rgba(0, 0, 0, 0.12)';
            g.fillRect(Math.random() * size, Math.random() * size, 1.4, 1.4);
        }

        var p = ctx.createPattern(tile, 'repeat');
        try { p.setTransform(new DOMMatrix([1 / dpr, 0, 0, 1 / dpr, 0, 0])); } catch (e) { /* older browsers */ }
        return p;
    }

    function layout() {
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        W = window.innerWidth;
        H = window.innerHeight;
        cx = W / 2;
        canvas.width = Math.round(W * dpr);
        canvas.height = Math.round(H * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        unit = Math.max(0.62, Math.min(1.25, Math.min(W, H * 1.25) / 900));
        sp = 20 * unit;
        tapeW = 34 * unit;
        pattern = makePattern();
    }

    function rr(x, y, w, h, r) {
        r = Math.min(r, w / 2, h / 2);
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.arcTo(x + w, y, x + w, y + h, r);
        ctx.arcTo(x + w, y + h, x, y + h, r);
        ctx.arcTo(x, y + h, x, y, r);
        ctx.arcTo(x, y, x + w, y, r);
        ctx.closePath();
    }

    /* ---------- Drawing ---------- */

    // Pushes a half outwards and down once the zipper is open
    function applyFall(side, f) {
        if (f <= 0) return;
        var e = f * f * f;
        var pivotX = side < 0 ? 0 : W;
        ctx.translate(side * e * W * 0.62, e * H * 0.3);
        ctx.translate(pivotX, 0);
        ctx.rotate(-side * e * 0.45);
        ctx.translate(-pivotX, 0);
        ctx.globalAlpha = 1 - Math.max(0, (f - 0.75) / 0.25);
    }

    function tapeSegment(side, ax, ay, bx, by) {
        var dx = bx - ax;
        var dy = by - ay;
        var L = Math.hypot(dx, dy) || 1;
        var nx = -side * dy / L;   // points towards the opening
        var ny = side * dx / L;

        ctx.fillStyle = COLOR.tape;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
        ctx.lineTo(bx - nx * tapeW, by - ny * tapeW);
        ctx.lineTo(ax - nx * tapeW, ay - ny * tapeW);
        ctx.closePath();
        ctx.fill();

        // Stitching on the tape
        ctx.save();
        ctx.setLineDash([6 * unit, 5 * unit]);
        ctx.strokeStyle = COLOR.stitch;
        ctx.lineWidth = 1.2;
        [0.2, 0.8].forEach(function (k) {
            var o = tapeW * k;
            ctx.beginPath();
            ctx.moveTo(ax - nx * o, ay - ny * o);
            ctx.lineTo(bx - nx * o, by - ny * o);
            ctx.stroke();
        });
        ctx.restore();
    }

    function drawHalf(side, ys, gap, slope) {
        var m = MARGIN;
        var outer = side < 0 ? -m : W + m;
        var topX = cx + side * (gap + slope * m);

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(outer, -m);
        ctx.lineTo(topX, -m);
        ctx.lineTo(cx, ys);
        ctx.lineTo(cx, H + m);
        ctx.lineTo(outer, H + m);
        ctx.closePath();
        ctx.clip();

        // Fabric
        ctx.fillStyle = pattern;
        ctx.fillRect(-m, -m, W + 2 * m, H + 2 * m);

        // Depth: darker towards the outer edge and next to the tape
        var g = ctx.createLinearGradient(side < 0 ? 0 : W, 0, cx, 0);
        g.addColorStop(0, 'rgba(0, 0, 0, 0.5)');
        g.addColorStop(0.5, 'rgba(0, 0, 0, 0)');
        g.addColorStop(1, 'rgba(0, 0, 0, 0.3)');
        ctx.fillStyle = g;
        ctx.fillRect(-m, -m, W + 2 * m, H + 2 * m);

        // Name, split across the two halves like on the hero
        var fs = Math.min(W * 0.1, 150);
        ctx.font = fs + 'px "Orelega One", Georgia, serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = 'rgba(164, 202, 198, 0.15)';
        ctx.fillText(side < 0 ? 'Nilesh' : 'Pandey', side < 0 ? W * 0.25 : W * 0.75, H * 0.52);

        // Zipper tape: slanted above the pull, straight below it
        tapeSegment(side, topX, -m, cx, ys);
        tapeSegment(side, cx, ys, cx, H + m);

        ctx.restore();
    }

    function drawTooth(px, py, ux, uy, nx, ny) {
        var th = sp * 0.46;
        var inset = 10 * unit;
        var protr = 20 * unit;

        ctx.save();
        ctx.transform(ux, uy, nx, ny, px, py);
        rr(-th / 2, -inset, th, inset + protr, th * 0.35);
        ctx.fillStyle = COLOR.tooth;
        ctx.fill();
        ctx.lineWidth = 1;
        ctx.strokeStyle = COLOR.toothEdge;
        ctx.stroke();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
        ctx.fillRect(-th / 2 + 1, -inset + 2, th * 0.3, inset + protr - 4);
        ctx.restore();
    }

    function drawTeeth(side, ys, gap, slope) {
        var m = MARGIN;
        var topX = cx + side * (gap + slope * m);
        var bx = cx;
        var by = ys;
        var dx = topX - bx;          // from the pull up to the top of the edge
        var dy = -m - by;
        var L = Math.hypot(dx, dy) || 1;
        var ux = dx / L;
        var uy = dy / L;
        var nx = side * dy / L;      // towards the opening
        var ny = -side * dx / L;

        var offset = side < 0 ? 0 : 0.5;   // the two rows interlock
        var kMin = Math.floor(-m / sp) - 1;
        var kMax = Math.ceil((H + m) / sp) + 1;

        for (var k = kMin; k <= kMax; k++) {
            var y = (k + offset) * sp;
            if (y >= ys) {
                drawTooth(cx, y, 0, 1, -side, 0);
            } else {
                var d = ys - y;
                if (d > L) continue;
                drawTooth(bx + ux * d, by + uy * d, ux, uy, nx, ny);
            }
        }
    }

    function drawPull() {
        var s = unit;

        // Link
        ctx.lineWidth = 4 * s;
        ctx.strokeStyle = '#A4CAC6';
        ctx.beginPath();
        ctx.ellipse(0, 12 * s, 6 * s, 12 * s, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Tab
        var tw = 40 * s;
        var th = 84 * s;
        var ty = 19 * s;
        ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
        ctx.shadowBlur = 12 * s;
        ctx.shadowOffsetY = 5 * s;
        var g = ctx.createLinearGradient(-tw / 2, 0, tw / 2, 0);
        g.addColorStop(0, '#4C7B75');
        g.addColorStop(0.35, '#E3F1EF');
        g.addColorStop(0.7, '#A4CAC6');
        g.addColorStop(1, '#3F6A64');
        ctx.fillStyle = g;
        ctx.strokeStyle = COLOR.tape;
        ctx.lineWidth = 1.5;
        rr(-tw / 2, ty, tw, th, 12 * s);
        ctx.fill();
        ctx.stroke();
        ctx.shadowColor = 'transparent';

        // Hole and engraved line
        ctx.fillStyle = COLOR.tape;
        rr(-tw * 0.2, ty + th * 0.62, tw * 0.4, th * 0.22, tw * 0.2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(10, 21, 20, 0.35)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(-tw * 0.28, ty + th * 0.2);
        ctx.lineTo(tw * 0.28, ty + th * 0.2);
        ctx.stroke();
    }

    function drawSlider(x, y, angle) {
        var w = 54 * unit;
        var h = 92 * unit;

        ctx.save();
        ctx.translate(x, y);

        ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
        ctx.shadowBlur = 14 * unit;
        ctx.shadowOffsetY = 6 * unit;
        var g = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
        g.addColorStop(0, '#4C7B75');
        g.addColorStop(0.3, '#E3F1EF');
        g.addColorStop(0.62, '#A4CAC6');
        g.addColorStop(1, '#3F6A64');
        ctx.fillStyle = g;
        ctx.strokeStyle = COLOR.tape;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-w / 2, -h * 0.5);
        ctx.lineTo(w / 2, -h * 0.5);
        ctx.lineTo(w * 0.34, h * 0.5);
        ctx.lineTo(-w * 0.34, h * 0.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.shadowColor = 'transparent';

        // Centre channel
        ctx.fillStyle = 'rgba(10, 21, 20, 0.55)';
        rr(-w * 0.07, -h * 0.38, w * 0.14, h * 0.72, w * 0.07);
        ctx.fill();

        // The pull swings from the top of the slider
        ctx.translate(0, -h * 0.5 + 8 * unit);
        ctx.rotate(angle);
        drawPull();

        ctx.restore();
    }

    function render(ys, fall, angle) {
        ctx.clearRect(0, 0, W, H);

        ys = Math.max(1, ys);
        var gap = Math.min(W * 0.1, ys * 0.15);
        var slope = gap / ys;

        [-1, 1].forEach(function (side) {
            ctx.save();
            applyFall(side, fall);
            drawHalf(side, ys, gap, slope);
            ctx.restore();
        });

        [-1, 1].forEach(function (side) {
            ctx.save();
            applyFall(side, fall);
            drawTeeth(side, ys, gap, slope);
            ctx.restore();
        });

        drawSlider(cx, ys, angle);
    }

    /* ---------- Motion ---------- */

    var theta = 0;   // pull angle
    var omega = 0;   // pull angular speed

    function stepPendulum(dt, drive) {
        var acc = -38 * theta - 1.6 * omega + drive;
        omega += acc * dt;
        theta += omega * dt;
        theta = Math.max(-0.9, Math.min(0.9, theta));
    }

    function ease(p) {
        return p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
    }

    var phase = 'idle';
    var unzipStart = 0;
    var lastNow = 0;
    var y0;

    function frame(now) {
        if (!lastNow) lastNow = now;
        var dt = Math.min(0.05, (now - lastNow) / 1000);
        lastNow = now;

        var ys = y0;
        var fall = 0;

        if (phase === 'idle') {
            stepPendulum(dt, 4 * Math.sin(now * 0.004));
        } else {
            var elapsed = now - unzipStart;
            var p = Math.min(1, elapsed / UNZIP_MS);
            ys = y0 + (H + 130 * unit - y0) * ease(p);
            stepPendulum(dt, 9 * Math.sin(now * 0.007));

            var fe = elapsed - UNZIP_MS * FALL_STARTS_AT;
            if (fe > 0) {
                fall = Math.min(1, fe / FALL_MS);
                root.style.pointerEvents = 'none';
            }
            if (fall >= 1) {
                finish();
                return;
            }
        }

        render(ys, fall, theta);
        requestAnimationFrame(frame);
    }

    function startUnzip() {
        if (phase !== 'idle') return;
        phase = 'unzip';
        unzipStart = performance.now();
        omega += 3.2;                         // a tug to set the pull swinging
        root.style.background = 'transparent'; // the page shows through the opening
        html.classList.remove('is-loading');   // lets the hero animations begin
    }

    /* ---------- Start ---------- */

    function delay(ms) {
        return new Promise(function (resolve) { setTimeout(resolve, ms); });
    }

    layout();
    y0 = 92 * unit;
    window.addEventListener('resize', function () {
        layout();
        y0 = 92 * unit;
    });
    requestAnimationFrame(frame);

    var pageLoaded = new Promise(function (resolve) {
        if (document.readyState === 'complete') resolve();
        else window.addEventListener('load', resolve, { once: true });
    });

    var fontsReady = (document.fonts && document.fonts.load)
        ? Promise.race([document.fonts.load('100px "Orelega One"'), delay(2500)]).catch(function () {})
        : Promise.resolve();

    Promise.race([
        Promise.all([pageLoaded, fontsReady, delay(MIN_SHOW_MS)]),
        delay(MAX_WAIT_MS)
    ]).then(startUnzip);
})();