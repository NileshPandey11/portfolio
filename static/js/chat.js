(function () {
    const launcher = document.getElementById('chatLauncher');
    const card = document.getElementById('chatCard');
    const closeBtn = document.getElementById('chatClose');
    const form = document.getElementById('chat-form');
    const input = document.getElementById('question');
    const sendBtn = document.getElementById('sendBtn');
    const messages = document.getElementById('messages');
    const chips = document.querySelectorAll('.chip');

    function setOpen(open) {
        card.classList.toggle('open', open);
        card.setAttribute('aria-hidden', String(!open));
        if (open) input.focus();
    }

    launcher.addEventListener('click', () => setOpen(!card.classList.contains('open')));
    closeBtn.addEventListener('click', () => setOpen(false));
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') setOpen(false);
    });

    function addMessage(text, classes) {
        const div = document.createElement('div');
        div.className = 'msg ' + classes;
        div.textContent = text;
        messages.appendChild(div);
        messages.scrollTop = messages.scrollHeight;
        return div;
    }

    function setBusy(busy) {
        input.disabled = busy;
        sendBtn.disabled = busy;
    }

    async function getBotReply(question) {
        try {
            const response = await fetch('/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ question: question })
            });
            const data = await response.json().catch(() => ({}));
            return data.answer || 'Something went wrong. Please try again.';
        } catch (err) {
            console.error('Chat request failed:', err);
            return 'Unable to reach the server. Please check your connection.';
        }
    }

    async function send(question) {
        question = (question || '').trim();
        if (!question || input.disabled) return;

        addMessage(question, 'user');
        input.value = '';
        setBusy(true);

        const typing = addMessage('', 'bot typing');
        typing.innerHTML = '<span></span><span></span><span></span>';

        const answer = await getBotReply(question);

        typing.remove();
        addMessage(answer, 'bot');
        setBusy(false);
        input.focus();
    }

    form.addEventListener('submit', (e) => {
        e.preventDefault();
        send(input.value);
    });

    chips.forEach((chip) => {
        chip.addEventListener('click', () => send(chip.dataset.q));
    });

    window.askNilesh = function (question) {
    setOpen(true);
    if (question && question.trim()) send(question);
    };
})();