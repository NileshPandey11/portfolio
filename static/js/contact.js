(function () {
    const section = document.getElementById('contact');
    if (!section) return;

    const art = document.getElementById('contactArt');
    const robot = document.getElementById('robot');
    const tilt = document.getElementById('robotTilt');
    const form = document.getElementById('contactForm');
    const submitBtn = document.getElementById('contactSubmit');
    const label = submitBtn.querySelector('.cbtn-label');
    const status = document.getElementById('contactStatus');
    const count = document.getElementById('cCount');
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const MAIL_TO = 'nilunbd2007@gmail.com';
    const ENDPOINT = 'https://api.web3forms.com/submit';
    const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

    /* ---------- Entrance ---------- */

    if (reduceMotion) {
        section.classList.add('in');
    } else {
        const io = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    section.classList.add('in');
                    io.disconnect();
                }
            });
        }, { threshold: 0.18 });
        io.observe(section);
    }

    /* ---------- The robot follows the pointer a little ---------- */

    if (!reduceMotion && art && tilt) {
        art.addEventListener('pointermove', function (e) {
            if (e.pointerType === 'touch') return;
            const r = art.getBoundingClientRect();
            const nx = (e.clientX - r.left) / r.width - 0.5;
            const ny = (e.clientY - r.top) / r.height - 0.5;
            tilt.style.setProperty('--rx', (nx * 20).toFixed(1) + 'px');
            tilt.style.setProperty('--ry', (ny * 12).toFixed(1) + 'px');
            tilt.style.setProperty('--rr', (nx * 2.5).toFixed(2) + 'deg');
        });

        art.addEventListener('pointerleave', function () {
            tilt.style.setProperty('--rx', '0px');
            tilt.style.setProperty('--ry', '0px');
            tilt.style.setProperty('--rr', '0deg');
        });
    }

    /* ---------- Character counter ---------- */

    const message = form.elements.message;
    message.addEventListener('input', function () {
        count.textContent = message.value.length + ' / ' + message.maxLength;
    });

    /* ---------- Validation ---------- */

    function fieldOf(input) {
        return input.closest('.field');
    }

    function setError(input, text) {
        const field = fieldOf(input);
        const err = field.querySelector('.field-error');
        field.classList.remove('has-error');
        if (text) {
            // Re-adding the class replays the shake
            void field.offsetWidth;
            field.classList.add('has-error');
            input.setAttribute('aria-invalid', 'true');
        } else {
            input.removeAttribute('aria-invalid');
        }
        err.textContent = text || '';
    }

    function validate() {
        const name = form.elements.name;
        const email = form.elements.email;
        let firstBad = null;

        if (!name.value.trim()) {
            setError(name, 'Please tell me your name.');
            firstBad = firstBad || name;
        } else {
            setError(name, '');
        }

        if (!EMAIL_RE.test(email.value.trim())) {
            setError(email, 'Please enter a valid email address.');
            firstBad = firstBad || email;
        } else {
            setError(email, '');
        }

        if (message.value.trim().length < 5) {
            setError(message, 'Please write a short message.');
            firstBad = firstBad || message;
        } else {
            setError(message, '');
        }

        if (firstBad) firstBad.focus();
        return !firstBad;
    }

    ['name', 'email', 'message'].forEach(function (key) {
        form.elements[key].addEventListener('input', function () {
            if (fieldOf(this).classList.contains('has-error')) setError(this, '');
        });
    });

    /* ---------- Feedback ---------- */

    function say(text, isError) {
        status.textContent = text;
        status.classList.toggle('is-error', !!isError);
    }

    function setState(state) {
        submitBtn.classList.toggle('is-sending', state === 'sending');
        submitBtn.classList.toggle('is-sent', state === 'sent');
        submitBtn.disabled = state === 'sending';
        label.textContent = state === 'sending' ? 'Sending…'
            : state === 'sent' ? 'Message sent'
            : 'Send message';
    }

    function celebrate() {
        if (robot) {
            robot.classList.remove('is-happy');
            void robot.offsetWidth;
            robot.classList.add('is-happy');
            setTimeout(function () { robot.classList.remove('is-happy'); }, 1000);
        }
        if (reduceMotion) return;

        const wrap = submitBtn.parentElement;
        const colors = ['#142927', '#2E6F67', '#A4CAC6', '#E3F1EF', '#7FB5AE'];
        for (let i = 0; i < 22; i++) {
            const piece = document.createElement('i');
            const angle = Math.random() * Math.PI * 2;
            const dist = 70 + Math.random() * 90;
            piece.className = 'confetti';
            piece.style.setProperty('--dx', Math.cos(angle) * dist + 'px');
            piece.style.setProperty('--dy', Math.sin(angle) * dist - 30 + 'px');
            piece.style.setProperty('--rot', (Math.random() * 720 - 360) + 'deg');
            piece.style.setProperty('--c', colors[i % colors.length]);
            wrap.appendChild(piece);
            setTimeout(function () { piece.remove(); }, 1000);
        }
    }

    function resetForm() {
        form.reset();
        count.textContent = '0 / ' + message.maxLength;
        setTimeout(function () { setState('idle'); }, 3500);
    }

    /* ---------- Submit ---------- */

    function openMailApp(data) {
        const subject = (data.topic ? data.topic + ': ' : 'Hello: ') + data.name;
        const body = data.message + '\n\nFrom: ' + data.name + ' (' + data.email + ')';
        window.location.href = 'mailto:' + MAIL_TO +
            '?subject=' + encodeURIComponent(subject) +
            '&body=' + encodeURIComponent(body);
    }

    form.addEventListener('submit', async function (e) {
        e.preventDefault();
        if (!validate()) return;

        // Spam trap: bots fill hidden fields, people do not
        if (form.elements.website.value) {
            setState('sent');
            say('Thank you. Your message has been sent.');
            return;
        }

        const topic = form.querySelector('input[name="topic"]:checked');
        const data = {
            name: form.elements.name.value.trim(),
            email: form.elements.email.value.trim(),
            topic: topic ? topic.value : '',
            message: message.value.trim()
        };
        const captcha = (form.querySelector('[name="h-captcha-response"]') || {}).value || '';

        setState('sending');
        say('');

        try {
            const controller = new AbortController();
            const timer = setTimeout(function () { controller.abort(); }, 10000);
            const res = await fetch(ENDPOINT, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
                body: JSON.stringify({
                    access_key: '8fe1afdf-40e7-4946-9ae4-2e889a9abb8c',
                    subject: (data.topic || 'Hello') + ': ' + data.name,
                    name: data.name,
                    email: data.email,
                    topic: data.topic,
                    message: data.message,
                    'h-captcha-response': captcha
                }),
                signal: controller.signal
            });
            clearTimeout(timer);

            if (!res.ok) throw new Error('Request failed: ' + res.status);

            setState('sent');
            say('Thank you, ' + data.name.split(' ')[0] + '. Your message is on its way.');
            if (window.hcaptcha) hcaptcha.reset();
            celebrate();
            resetForm();
        } catch (err) {
            // The server could not take the message, so hand it to the visitor's email app instead
            setState('idle');
            say('Almost there. Your email app is opening with the message ready to send. If nothing opens, write to ' + MAIL_TO + '.');
            openMailApp(data);
        }
    });
})();