(function () {
    const stage = document.getElementById('certStage');
    if (!stage) return;

    const wheel = stage.querySelector('.cert-wheel');
    const cards = Array.from(wheel.querySelectorAll('.cert-card'));
    const zones = Array.from(stage.querySelectorAll('.cert-zone'));
    const touchOnly = window.matchMedia('(hover: none)');

    let angles = [];
    let active = -1;

    // Spread the cards in a fan around the dial
    function layout() {
        const count = cards.length;
        const spread = window.innerWidth < 700 ? 84 : 112;
        const step = count > 1 ? spread / (count - 1) : 0;

        angles = cards.map(function (_, i) { return (i - (count - 1) / 2) * step; });

        cards.forEach(function (card, i) {
            card.style.setProperty('--a', angles[i] + 'deg');
            card.style.setProperty('--i', i);
        });
        zones.forEach(function (zone, i) {
            zone.style.setProperty('--a', angles[i] + 'deg');
        });

        turnWheel();
    }

    // Turning the wheel by the opposite angle brings the chosen card upright to the top
    function turnWheel() {
        wheel.style.setProperty('--wheel', active > -1 ? (-angles[active]) + 'deg' : '0deg');
    }

    function setActive(index) {
        if (index === active) return;
        active = index;
        stage.classList.toggle('has-active', index > -1);
        cards.forEach(function (card, i) {
            card.classList.toggle('is-active', i === index);
        });
        turnWheel();
    }

    zones.forEach(function (zone, i) {
        zone.addEventListener('pointerenter', function (e) {
            if (e.pointerType !== 'touch') setActive(i);
        });

        // On touch screens the first tap brings the card forward, the second opens it
        zone.addEventListener('click', function (e) {
            if (touchOnly.matches && active !== i) {
                e.preventDefault();
                setActive(i);
            }
        });
    });

    cards.forEach(function (card, i) {
        card.addEventListener('pointerenter', function (e) {
            if (e.pointerType !== 'touch') setActive(i);
        });
        card.addEventListener('focus', function () { setActive(i); });
        card.addEventListener('focusout', function (e) {
            if (!e.relatedTarget || !stage.contains(e.relatedTarget)) {
                if (!stage.matches(':hover')) setActive(-1);
            }
        });
    });

    stage.addEventListener('pointerleave', function (e) {
        if (e.pointerType !== 'touch') setActive(-1);
    });

    // Tapping elsewhere sends the fan back to rest
    document.addEventListener('pointerdown', function (e) {
        if (active > -1 && !stage.contains(e.target)) setActive(-1);
    });

    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') setActive(-1);
    });

    window.addEventListener('resize', layout);
    layout();

    // Open the fan when it first scrolls into view
    const io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
            if (entry.isIntersecting) {
                stage.classList.add('in');
                setTimeout(function () { stage.classList.add('ready'); }, 1500);
                io.disconnect();
            }
        });
    }, { threshold: 0.25 });

    io.observe(stage);
})();