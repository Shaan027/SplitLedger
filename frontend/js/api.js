const api = (() => {
    async function req(method, url, body, keepalive) {
        const opts = { method, credentials: 'same-origin', headers: {}, keepalive: !!keepalive };
        if (method !== 'GET') {
            opts.headers['Content-Type'] = 'application/json';
            opts.body = JSON.stringify(body === undefined ? {} : body);
        }
        const res = await fetch(url, opts);
        if (res.status === 401) {
            window.location.href = '/login.html';
            throw new Error('unauthorized');
        }
        if (!res.ok) throw new Error('request failed');
        return res.status === 204 ? null : res.json();
    }

    const pending = {};
    const timers = {};

    function queue(key, url, data) {
        pending[key] = { url, data };
        clearTimeout(timers[key]);
        timers[key] = setTimeout(() => flush(key), 250);
    }

    function flush(key, keepalive) {
        const p = pending[key];
        if (!p) return;
        delete pending[key];
        clearTimeout(timers[key]);
        req('PUT', p.url, p.data, keepalive).catch(() => {
            if (typeof notify === 'function') notify('Could not save changes');
        });
    }

    function flushAll() {
        Object.keys(pending).forEach(k => flush(k, true));
    }

    window.addEventListener('pagehide', flushAll);
    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') flushAll();
    });

    return {
        getState: () => req('GET', '/api/state'),
        saveGroup: (data) => queue('group', '/api/group', data),
        saveFlat: (data) => queue('flat', '/api/flat', data),
        logout: () => { flushAll(); return req('POST', '/api/auth/logout'); }
    };
})();
