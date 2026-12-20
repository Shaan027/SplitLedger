(function () {
    const $ = (id) => document.getElementById(id);

    // already signed in -> go to the app
    fetch('/api/auth/me', { credentials: 'same-origin' })
        .then((r) => { if (r.ok) window.location.replace('/'); })
        .catch(() => {});

    // ---------- build the scene ----------
    function box(size, height, y, c, windows) {
        const wins = windows
            ? [0, 1, 2].map((i) => `<i class="win${(i + windows) % 2 ? ' mint' : ''}" style="animation-delay:${i * .7}s"></i>`).join('')
            : '';
        return `<div class="box" style="--s:${size}px;--h:${height}px;--y:${y}px;--c1:${c[0]};--c2:${c[1]};--c3:${c[2]}">
            <div class="f front">${wins}</div><div class="f right">${wins}</div>
            <div class="f back">${wins}</div><div class="f left">${wins}</div>
            <div class="f top"></div></div>`;
    }

    const G = 125; // ground level
    const blue = ['#0369a1', '#075985', '#38bdf8'];
    const green = ['#047857', '#065f46', '#34d399'];
    let html = box(230, 14, G - 7, ['#94a3b8', '#64748b', '#cbd5e1'], 0);
    [blue, green, blue].forEach((c, i) => {
        html += box(160, 66, G - 14 - 33 - i * 66, c, i + 1);
    });
    html += box(100, 12, G - 14 - 198 - 6, ['#334155', '#1e293b', '#475569'], 0);
    $('tower').innerHTML = html;

    $('orbit').innerHTML = [0, 120, 240].map((a, i) =>
        `<div class="coin-arm" style="--a:${a}deg"><div class="coin" style="animation-delay:${-i * 1.1}s"><span>₹</span><span>₹</span></div></div>`
    ).join('');

    // ---------- mouse parallax / card tilt ----------
    const world = $('world'), tilt = $('tilt');
    const fine = window.matchMedia('(hover: hover)').matches;
    if (fine) {
        window.addEventListener('mousemove', (e) => {
            const nx = e.clientX / window.innerWidth - 0.5;
            const ny = e.clientY / window.innerHeight - 0.5;
            world.style.setProperty('--mx', (nx * 24) + 'deg');
            world.style.setProperty('--my', (ny * -12) + 'deg');
            const r = $('cardWrap').getBoundingClientRect();
            const cx = (e.clientX - (r.left + r.width / 2)) / window.innerWidth;
            const cy = (e.clientY - (r.top + r.height / 2)) / window.innerHeight;
            tilt.style.setProperty('--ty', (cx * 14) + 'deg');
            tilt.style.setProperty('--tx', (cy * -14) + 'deg');
        });
    }

    // ---------- flip ----------
    const flipper = $('flipper');
    $('toSignup').onclick = () => { flipper.classList.add('flipped'); $('suUser').focus({ preventScroll: true }); };
    $('toLogin').onclick = () => { flipper.classList.remove('flipped'); $('liUser').focus({ preventScroll: true }); };

    document.querySelectorAll('.eye').forEach((b) => {
        b.onclick = () => {
            const inp = $(b.dataset.target);
            const show = inp.type === 'password';
            inp.type = show ? 'text' : 'password';
            b.textContent = show ? 'Hide' : 'Show';
        };
    });

    // ---------- submit ----------
    async function send(url, payload, msgEl, btn) {
        msgEl.textContent = '';
        btn.disabled = true;
        try {
            const res = await fetch(url, {
                method: 'POST',
                credentials: 'same-origin',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                msgEl.textContent = data.error || 'Something went wrong';
                return;
            }
            window.location.href = '/';
        } catch (e) {
            msgEl.textContent = 'Server not reachable';
        } finally {
            btn.disabled = false;
        }
    }

    $('loginForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const username = $('liUser').value.trim(), password = $('liPass').value;
        if (!username || !password) { $('liMsg').textContent = 'Enter username and password'; return; }
        send('/api/auth/login', { username, password }, $('liMsg'), $('liBtn'));
    });

    $('signupForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const username = $('suUser').value.trim(), password = $('suPass').value;
        if (!/^[A-Za-z0-9_]{3,30}$/.test(username)) { $('suMsg').textContent = 'Username: 3-30 letters, numbers or _'; return; }
        if (password.length < 6) { $('suMsg').textContent = 'Password must be at least 6 characters'; return; }
        if (password !== $('suPass2').value) { $('suMsg').textContent = 'Passwords do not match'; return; }
        send('/api/auth/register', { username, password }, $('suMsg'), $('suBtn'));
    });
})();
