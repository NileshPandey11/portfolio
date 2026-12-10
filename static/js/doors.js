(function () {
    const stage = document.getElementById('doorsStage');
    if (!stage) return;

    const slots = Array.from(stage.querySelectorAll('.door-slot'));
    // Mouse users: doors open on hover. Touch users: tap to open or close.
    const canHover = window.matchMedia('(hover: hover) and (pointer: fine)');
    let openIndex = -1;

    function setOpen(index) {
        if (index === openIndex) return;
        openIndex = index;
        stage.classList.toggle('has-open', index > -1);

        slots.forEach(function (slot, i) {
            const isOpen = i === index;
            slot.classList.toggle('is-open', isOpen);
            slot.querySelector('.door').setAttribute('aria-expanded', String(isOpen));
            slot.querySelector('.door-hint').textContent = isOpen ? 'Tap to close' : 'Tap to enter';
        });
    }

    slots.forEach(function (slot, i) {
        const door = slot.querySelector('.door');
        slot.style.setProperty('--i', i);
        slot.querySelector('.door-hint').textContent = 'Tap to enter';

        // Hover opens the door
        door.addEventListener('pointerenter', function (e) {
            if (e.pointerType === 'mouse' && canHover.matches) setOpen(i);
        });

        // Keyboard users: focusing a door opens it
        door.addEventListener('focus', function () {
            if (door.matches(':focus-visible')) setOpen(i);
        });

        // Click: touch toggles, mouse keeps the door open
        door.addEventListener('click', function () {
            if (canHover.matches) setOpen(i);
            else setOpen(openIndex === i ? -1 : i);
        });
    });

    // Moving the mouse off the whole row closes the open door
    stage.addEventListener('pointerleave', function (e) {
        if (e.pointerType === 'mouse') setOpen(-1);
    });

    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && openIndex > -1) setOpen(-1);
    });

    // Touch: tapping empty space closes the open door
    stage.addEventListener('pointerdown', function (e) {
        if (openIndex === -1 || e.pointerType === 'mouse') return;
        if (e.target.closest('.door') || e.target.closest('.door-info')) return;
        setOpen(-1);
    });

    // Cascade entrance when the doors first scroll into view
    const io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
            if (entry.isIntersecting) {
                stage.classList.add('in');
                io.disconnect();
            }
        });
    }, { threshold: 0.25 });

    io.observe(stage);
})();