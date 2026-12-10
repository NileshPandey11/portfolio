(function () {
    const nav = document.getElementById('flipNav');
    if (!nav) return;

    const link = document.getElementById('flipLink');
    const over = document.getElementById('flipOver');
    const overLabel = document.getElementById('flipOverLabel');
    const underLabel = document.getElementById('flipUnderLabel');
    const rings = nav.querySelector('.flip-rings');

    const items = [
        {
            label: 'LinkedIn',
            href: 'https://www.linkedin.com/in/nilesh-pandey-1a403933a/',
            aria: 'Connect with Nilesh on LinkedIn'
        },
        {
            label: 'GitHub',
            href: 'https://github.com/NileshPandey11',
            aria: 'Explore Nilesh\u2019s code on GitHub'
        },
        {
            label: 'Email',
            href: 'mailto:nilunbd2007@gmail.com',
            aria: 'Send Nilesh an email'
        }
    ];

    const FLIP_EVERY_MS = 2800;
    const FLIP_FALLBACK_MS = 1000;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let current = 0;
    let paused = false;
    let flipping = false;

    // Build the spiral binding
    for (let i = 0; i < 9; i++) {
        rings.appendChild(document.createElement('i'));
    }

    function applyLink(item) {
        link.href = item.href;
        link.setAttribute('aria-label', item.aria);
        if (item.href.indexOf('http') === 0) {
            link.target = '_blank';
            link.rel = 'noopener';
        } else {
            link.removeAttribute('target');
            link.removeAttribute('rel');
        }
    }

    function render(index) {
        const next = (index + 1) % items.length;
        overLabel.textContent = items[index].label;
        underLabel.textContent = items[next].label;
    }

    function finish(next, onEnd) {
        if (!flipping) return;
        over.removeEventListener('transitionend', onEnd);
        current = next;

        // Reset the top page instantly, without animating the return
        over.classList.add('no-anim');
        over.classList.remove('is-flipping');
        render(current);
        void over.offsetWidth;
        over.classList.remove('no-anim');

        flipping = false;
    }

    function flip() {
        if (flipping || paused || document.hidden) return;
        flipping = true;

        const next = (current + 1) % items.length;
        applyLink(items[next]);

        if (reduceMotion) {
            finish(next, function () {});
            return;
        }

        function onEnd(e) {
            if (e.target === over && e.propertyName === 'transform') {
                finish(next, onEnd);
            }
        }

        over.addEventListener('transitionend', onEnd);
        over.classList.add('is-flipping');

        // Safety net in case the transition event never fires
        setTimeout(function () { finish(next, onEnd); }, FLIP_FALLBACK_MS);
    }

    // Pause while the visitor is interacting with the card
    nav.addEventListener('mouseenter', function () { paused = true; });
    nav.addEventListener('mouseleave', function () { paused = false; });
    nav.addEventListener('focusin', function () { paused = true; });
    nav.addEventListener('focusout', function () { paused = false; });

    render(current);
    applyLink(items[current]);
    setInterval(flip, FLIP_EVERY_MS);
})();