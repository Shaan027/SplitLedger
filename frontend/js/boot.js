(async () => {
    try {
        window.__serverState = await api.getState();
    } catch (e) {
        return;
    }

    const load = (src) => new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = src;
        s.onload = resolve;
        s.onerror = reject;
        document.body.appendChild(s);
    });

    await load('js/app.js');
    await load('js/flat.js');

    document.getElementById('logoutBtn').addEventListener('click', async () => {
        try { await api.logout(); } catch (e) {}
        window.location.href = '/login.html';
    });
})();
