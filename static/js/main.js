(function () {
    // Ye class CSS ke reveal animation ko on karti hai. Bina JS ke content hamesha dikhta hai.
    document.documentElement.classList.add('js-ready');

    // Sections scroll karne par fade-in
    const io = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                entry.target.classList.add('in');
                io.unobserve(entry.target);
            }
        });
    }, { threshold: 0.15 });

    document.querySelectorAll('.reveal').forEach((el) => io.observe(el));

    // Mini nav: hero ke baad dikhe
    const mini = document.getElementById('miniNav');
    const hero = document.getElementById('top');

    function updateMiniNav() {
        mini.classList.toggle('show', window.scrollY > hero.offsetHeight * 0.6);
    }

    window.addEventListener('scroll', updateMiniNav, { passive: true });
    updateMiniNav();
})();