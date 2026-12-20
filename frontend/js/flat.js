(function () {
    const $ = id => document.getElementById(id);
    let fl = null, tm;
    fl = window.__serverState && window.__serverState.flat;
    if (!fl || !Array.isArray(fl.mates)) {
        fl = { mates: [...store.friends], items: (window.__oldFlat || []).map(e => ({ id: e.id, title: e.title, date: e.date, amt: e.amount, by: e.paidBy, split: e.splitWith })) };
    }
    const fa = $('fa'), svg = $('faSvg');
    const save = () => api.saveFlat(fl);
    $('faDate').value = todayISO();

    function box(a, hh, y, c) {
        const v = a / 2, t = y - hh;
        return `<polygon points="0,${t - v} ${a},${t} 0,${t + v} ${-a},${t}" fill="${c[0]}"/>` +
               `<polygon points="${-a},${t} 0,${t + v} 0,${y + v} ${-a},${y}" fill="${c[1]}"/>` +
               `<polygon points="0,${t + v} ${a},${t} ${a},${y} 0,${y + v}" fill="${c[2]}"/>`;
    }
    function paint() {
        const pal = [['#7dd3fc', '#0369a1', '#0284c7'], ['#6ee7b7', '#047857', '#059669'], ['#7dd3fc', '#0369a1', '#0284c7']];
        let s = '<ellipse class="gsh" cx="0" cy="62" rx="120" ry="40"/><g class="fl" style="--d:0s">' + box(100, 10, 40, ['#e2e8f0', '#94a3b8', '#cbd5e1']) + '</g>';
        for (let i = 0; i < 3; i++) {
            const y = 30 - i * 48;
            const win = k => [.12, .58].map(x => `<rect class="win" style="--d:${(2.4 + i * .3 + k * .15).toFixed(2)}s" x="${x}" y=".25" width=".3" height=".5" rx=".04"/>`).join('');
            s += `<g class="fl" style="--d:${(.4 + i * .5).toFixed(1)}s">${box(80, 48, y, pal[i])}` +
                 `<g transform="matrix(80,40,0,48,-80,${y - 48})">${win(0)}</g>` +
                 `<g transform="matrix(80,-40,0,48,0,${y - 48 + 40})">${win(1)}</g></g>`;
        }
        s += `<g class="fl" style="--d:1.9s">${box(90, 10, -114, ['#94a3b8', '#334155', '#475569'])}</g>`;
        svg.innerHTML = s;
    }
    function replay() {
        clearTimeout(tm);
        fa.classList.remove('built');
        paint();
        fa.scrollTop = 0;
        tm = setTimeout(() => fa.classList.add('built'), 3800);
    }
    function openFlat() { fa.classList.add('open'); document.body.style.overflow = 'hidden'; render(); replay(); }
    function closeFlat() { clearTimeout(tm); fa.classList.remove('open', 'built'); document.body.style.overflow = ''; }

    function prev() {
        const a = parseFloat($('faAmt').value), n = $('faSplit').querySelectorAll('input:checked').length;
        $('faPrev').textContent = a > 0 && n ? `Each pays ${fmt(a / n)} (${n} ${n > 1 ? 'people' : 'person'})` : '';
    }

    function render() {
        const m = fl.mates, it = fl.items, bal = {}, sp = {};
        m.forEach(f => { bal[f] = 0; sp[f] = 0; });
        it.forEach(e => {
            const p = e.split.filter(x => m.includes(x));
            if (!p.length) return;
            if (e.by in bal) { bal[e.by] += e.amt; sp[e.by] += e.amt; }
            p.forEach(x => { bal[x] -= e.amt / p.length; });
        });
        const tot = it.reduce((s, e) => s + e.amt, 0);
        $('faTotal').textContent = fmt(tot);
        $('faShare').textContent = fmt(m.length ? tot / m.length : 0);

        $('faMates').innerHTML = m.length ? m.map((f, i) => {
            const v = bal[f], c = v > .01 ? 'pos' : v < -.01 ? 'neg' : 'zero';
            const t = v > .01 ? `+${fmt(v)} back` : v < -.01 ? `-${fmt(-v)} due` : 'Settled';
            return `<div class="friend-box"><div class="friend-head"><div class="friend-identity"><div class="f-avatar" style="background:${colorFor(i)}">${esc(initials(f))}</div><div><div class="f-name">${esc(f)}</div><div class="f-role">Spent ${fmt(sp[f])}</div></div></div><button type="button" class="x-btn" title="Remove" data-rm="${esc(f)}">&times;</button></div><div class="f-bal-line"><span class="meta" style="margin:0">Net</span><span class="${c}">${t}</span></div></div>`;
        }).join('') : '<div class="empty-state">Add flatmates to begin.</div>';

        const pv = $('faPaid').value;
        $('faPaid').innerHTML = m.map(f => `<option>${esc(f)}</option>`).join('');
        if (m.includes(pv)) $('faPaid').value = pv;
        const off = [...$('faSplit').querySelectorAll('input')].filter(c => !c.checked).map(c => c.value);
        $('faSplit').innerHTML = m.map(f => `<label class="split-check"><input type="checkbox" value="${esc(f)}" ${off.includes(f) ? '' : 'checked'}><span>${esc(f)}</span></label>`).join('');

        const tr = computeTransfers(bal);
        $('faSettle').innerHTML = tr.length ? tr.map(t => `<div class="item-row"><div><strong>${esc(t.from)}</strong> &rarr; <strong>${esc(t.to)}</strong></div><span class="pay-chip">${fmt(t.amount)}</span></div>`).join('') : '<div class="empty-state">All settled up!</div>';

        $('faLog').innerHTML = it.length ? [...it].sort((a, b) => (b.date || '').localeCompare(a.date || '') || b.id - a.id).map(e => `<div class="item-row"><div><strong>${esc(e.title)}</strong><div class="meta">Bought by ${esc(e.by)} &bull; ${esc(e.date || '')} &bull; ${fmt(e.amt / e.split.length)} each (${e.split.length})</div></div><div style="display:flex;align-items:center;gap:.55rem"><strong>${fmt(e.amt)}</strong><button type="button" class="btn btn-del" data-d="${e.id}">Delete</button></div></div>`).join('') : '<div class="empty-state">No items yet. Add the first one!</div>';
        save(); prev();
    }

    $('openFlat').onclick = openFlat;
    $('openGrp').onclick = () => document.querySelector('.squad-banner').scrollIntoView({ behavior: 'smooth' });
    $('faBack').onclick = closeFlat;
    $('faReplay').onclick = replay;
    $('faStage').onclick = () => { if (!fa.classList.contains('built')) { clearTimeout(tm); fa.classList.add('built'); } };
    $('faAmt').addEventListener('input', prev);
    $('faSplit').addEventListener('change', prev);

    $('faForm').addEventListener('submit', e => {
        e.preventDefault();
        const title = $('faItem').value.trim(), amt = parseFloat($('faAmt').value), by = $('faPaid').value;
        const split = [...$('faSplit').querySelectorAll('input:checked')].map(c => c.value);
        if (!title || isNaN(amt) || amt <= 0) return;
        if (!by) { alert('Add at least one flatmate first.'); return; }
        if (!split.length) { alert('Select at least one person to split with.'); return; }
        fl.items.push({ id: Date.now(), title, date: $('faDate').value || todayISO(), amt, by, split });
        $('faItem').value = ''; $('faAmt').value = '';
        render(); notify('Item added & split');
    });
    $('faMateForm').addEventListener('submit', e => {
        e.preventDefault();
        const n = $('faMateIn').value.trim();
        if (!n) return;
        if (fl.mates.some(f => f.toLowerCase() === n.toLowerCase())) { alert('Already in the list.'); return; }
        fl.mates.push(n); $('faMateIn').value = ''; render();
    });
    $('faMates').addEventListener('click', e => {
        const b = e.target.closest('[data-rm]'); if (!b) return;
        const n = b.dataset.rm;
        fl.mates = fl.mates.filter(f => f !== n);
        fl.items = fl.items.filter(x => x.by !== n).map(x => ({ ...x, split: x.split.filter(p => p !== n) })).filter(x => x.split.length);
        render();
    });
    $('faLog').addEventListener('click', e => {
        const b = e.target.closest('[data-d]'); if (!b) return;
        fl.items = fl.items.filter(x => x.id !== Number(b.dataset.d)); render();
    });
    render();
})();
