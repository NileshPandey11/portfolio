(function () {
    const form = document.getElementById('askBar');
    if (!form) return;

    const input = document.getElementById('askInput');

    const prompts = [
        'Ask about Nilesh\u2019s projects',
        'Explore his data science skills',
        'See how the RAG chatbot works',
        'Find the fastest way to reach him'
    ];

    const IDLE_PLACEHOLDER = 'Ask me anything about Nilesh';
    const FOCUS_PLACEHOLDER = 'Type your question and press Enter';
    const TYPE_MS = 55;
    const DELETE_MS = 28;
    const HOLD_MS = 1800;
    const GAP_MS = 350;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let promptIndex = 0;
    let charIndex = 0;
    let deleting = false;
    let timer = null;

    function tick() {
        const text = prompts[promptIndex];

        if (!deleting) {
            charIndex += 1;
            input.placeholder = text.slice(0, charIndex);
            if (charIndex === text.length) {
                deleting = true;
                timer = setTimeout(tick, HOLD_MS);
                return;
            }
            timer = setTimeout(tick, TYPE_MS);
        } else {
            charIndex -= 1;
            input.placeholder = text.slice(0, charIndex);
            if (charIndex === 0) {
                deleting = false;
                promptIndex = (promptIndex + 1) % prompts.length;
                timer = setTimeout(tick, GAP_MS);
                return;
            }
            timer = setTimeout(tick, DELETE_MS);
        }
    }

    function startTyping() {
        if (reduceMotion) {
            input.placeholder = IDLE_PLACEHOLDER;
            return;
        }
        clearTimeout(timer);
        timer = setTimeout(tick, GAP_MS);
    }

    function stopTyping() {
        clearTimeout(timer);
        input.placeholder = FOCUS_PLACEHOLDER;
    }

    input.addEventListener('focus', stopTyping);
    input.addEventListener('blur', function () {
        if (!input.value) {
            charIndex = 0;
            deleting = false;
            startTyping();
        }
    });

    form.addEventListener('submit', function (e) {
        e.preventDefault();
        const question = input.value.trim();

        // Play the ripple
        form.classList.add('is-sending');
        setTimeout(function () { form.classList.remove('is-sending'); }, 700);

        input.value = '';
        input.blur();

        // Hand the question over to the chat widget
        if (typeof window.askNilesh === 'function') {
            window.askNilesh(question);
        }
    });

    startTyping();
})();