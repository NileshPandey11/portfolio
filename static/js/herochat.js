(function () {
    const hero = document.getElementById('top');
    const form = document.getElementById('askBar');
    const input = document.getElementById('askInput');
    const panel = document.getElementById('stageChat');
    const messages = document.getElementById('stageMessages');
    const closeBtn = document.getElementById('stageClose');

    if (!hero || !form || !input || !panel || !messages) return;

    const sendBtn = form.querySelector('.ask-btn');
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* ---------- Placeholder typewriter ---------- */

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
        clearTimeout(timer);
        if (reduceMotion) {
            input.placeholder = IDLE_PLACEHOLDER;
            return;
        }
        charIndex = 0;
        deleting = false;
        timer = setTimeout(tick, GAP_MS);
    }

    function stopTyping() {
        clearTimeout(timer);
        input.placeholder = FOCUS_PLACEHOLDER;
    }

    /* ---------- Open and close ---------- */

    let isOpen = false;
    let busy = false;

    function openChat() {
        if (isOpen) return;
        isOpen = true;
        hero.classList.add('chat-open');
        panel.setAttribute('aria-hidden', 'false');
        stopTyping();
    }

    function closeChat() {
        if (!isOpen) return;
        isOpen = false;
        hero.classList.remove('chat-open');
        panel.setAttribute('aria-hidden', 'true');
        input.blur();
        if (!input.value) startTyping();
    }

    input.addEventListener('focus', function () {
        openChat();
        stopTyping();
    });

    input.addEventListener('blur', function () {
        if (!isOpen && !input.value) startTyping();
    });

    closeBtn.addEventListener('click', closeChat);

    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') closeChat();
    });

    // Clicking anywhere outside the panel and the bar closes the chat
    document.addEventListener('pointerdown', function (e) {
        if (!isOpen) return;
        if (panel.contains(e.target) || form.contains(e.target)) return;
        closeChat();
    });

    /* ---------- Messages ---------- */

    function scrollDown() {
        messages.scrollTop = messages.scrollHeight;
    }

    function addMessage(text, side) {
        const div = document.createElement('div');
        div.className = 'smsg ' + side;
        div.textContent = text;
        messages.appendChild(div);
        scrollDown();
        return div;
    }

    function addTyping() {
        const div = addMessage('', 'bot typing');
        div.innerHTML = '<span></span><span></span><span></span>';
        return div;
    }

    // Reveals the assistant reply gradually
    function addBotMessage(text) {
        return new Promise(function (resolve) {
            const div = addMessage('', 'bot');

            if (reduceMotion) {
                div.textContent = text;
                scrollDown();
                resolve();
                return;
            }

            const step = Math.max(1, Math.ceil(text.length / 160));
            let shown = 0;

            (function reveal() {
                shown = Math.min(text.length, shown + step);
                div.textContent = text.slice(0, shown);
                scrollDown();
                if (shown < text.length) {
                    setTimeout(reveal, 16);
                } else {
                    resolve();
                }
            })();
        });
    }

    async function getReply(question) {
        try {
            const response = await fetch('/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ question: question })
            });
            const data = await response.json().catch(function () { return {}; });
            return data.answer || 'Something went wrong. Please try again.';
        } catch (err) {
            console.error('Chat request failed:', err);
            return 'Unable to reach the server. Please check your connection.';
        }
    }

    function setBusy(state) {
        busy = state;
        input.disabled = state;
        sendBtn.disabled = state;
        hero.classList.toggle('is-thinking', state);
    }

    function playRipple() {
        form.classList.add('is-sending');
        setTimeout(function () { form.classList.remove('is-sending'); }, 700);
    }

    async function send(question) {
        question = (question || '').trim();
        if (!question || busy) return;

        openChat();

        const chips = document.getElementById('stageChips');
        if (chips) chips.remove();

        playRipple();
        addMessage(question, 'user');
        input.value = '';
        setBusy(true);

        const typing = addTyping();
        const answer = await getReply(question);
        typing.remove();
        await addBotMessage(answer);

        setBusy(false);
        if (isOpen) input.focus();
    }

    form.addEventListener('submit', function (e) {
        e.preventDefault();
        const question = input.value.trim();

        if (!question) {
            openChat();
            input.focus();
            return;
        }
        send(question);
    });

    // Quick-question chips
    messages.addEventListener('click', function (e) {
        const chip = e.target.closest('.stage-chip');
        if (chip) send(chip.dataset.q);
    });

    startTyping();
})();