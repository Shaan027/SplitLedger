const avatarPalette = ['#0284c7', '#2563eb', '#7c3aed', '#db2777', '#0d9488', '#ea580c'];

function todayISO() {
    return new Date().toISOString().split('T')[0];
}

const seed = {
    currency: '₹',
    friends: ['Aarav', 'Rohan', 'Priya', 'Ananya'],
    expenses: [
        {
            id: 2,
            title: 'Weekend Dinner & Dessert',
            type: 'group',
            date: todayISO(),
            amount: 1600,
            paidBy: 'Aarav',
            splitWith: ['Aarav', 'Rohan', 'Priya', 'Ananya']
        }
    ]
};

let store = loadStore();
let activeFilter = 'all';

const currencySelect = document.getElementById('currencySelect');
const resetBtn = document.getElementById('resetBtn');
const flat3dStage = document.getElementById('flat3dStage');
const flatBlock3d = document.getElementById('flatBlock3d');
const tilt3dBtn = document.getElementById('tilt3dBtn');
const hide3dBtn = document.getElementById('hide3dBtn');
const flat3dTotal = document.getElementById('flat3dTotal');
const flat3dShare = document.getElementById('flat3dShare');
const friendForm = document.getElementById('friendForm');
const friendInput = document.getElementById('friendInput');
const squadCards = document.getElementById('squadCards');
const squadMeta = document.getElementById('squadMeta');
const expenseForm = document.getElementById('expenseForm');
const expenseTitle = document.getElementById('expenseTitle');
const expenseType = document.getElementById('expenseType');
const expenseDate = document.getElementById('expenseDate');
const expenseAmount = document.getElementById('expenseAmount');
const paidBySelect = document.getElementById('paidBySelect');
const splitPills = document.getElementById('splitPills');
const filterTabs = document.getElementById('filterTabs');
const expenseList = document.getElementById('expenseList');
const totalMoneyVal = document.getElementById('totalMoneyVal');
const flatDailyVal = document.getElementById('flatDailyVal');
const payoutCountLabel = document.getElementById('payoutCountLabel');
const settlementList = document.getElementById('settlementList');
const copyBtn = document.getElementById('copyBtn');
const toast = document.getElementById('toast');

expenseDate.value = todayISO();

function open3DFlatBlock() {
    flat3dStage.classList.add('active');
}

function loadStore() {
    const g = window.__serverState && window.__serverState.group;
    window.__oldFlat = [];
    if (!g) return structuredClone(seed);
    return {
        currency: g.currency || '₹',
        friends: Array.isArray(g.friends) ? g.friends : [],
        expenses: Array.isArray(g.expenses) ? g.expenses : []
    };
}

function saveStore() {
    api.saveGroup(store);
}

function fmt(num) {
    const sign = num < 0 ? '-' : '';
    return `${sign}${store.currency}${Math.abs(num).toFixed(2)}`;
}

function initials(name) {
    return name.trim().split(/\s+/).slice(0, 2).map(w => w[0]?.toUpperCase() || '').join('') || '?';
}

function colorFor(idx) {
    return avatarPalette[idx % avatarPalette.length];
}

function esc(str) {
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function notify(msg) {
    toast.textContent = msg;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 2000);
}

function computeNetBalances() {
    const bal = {};
    store.friends.forEach(f => { bal[f] = 0; });

    store.expenses.forEach(exp => {
        const participants = exp.splitWith.filter(f => store.friends.includes(f));
        if (!participants.length) return;
        if (bal[exp.paidBy] !== undefined) bal[exp.paidBy] += exp.amount;
        const share = exp.amount / participants.length;
        participants.forEach(p => { bal[p] -= share; });
    });

    return bal;
}

function computeTransfers(bal) {
    const debtors = [];
    const creditors = [];

    Object.entries(bal).forEach(([person, amount]) => {
        const r = Math.round(amount * 100) / 100;
        if (r < -0.01) debtors.push({ person, amt: Math.abs(r) });
        else if (r > 0.01) creditors.push({ person, amt: r });
    });

    debtors.sort((a, b) => b.amt - a.amt);
    creditors.sort((a, b) => b.amt - a.amt);

    const transfers = [];
    let i = 0, j = 0;

    while (i < debtors.length && j < creditors.length) {
        const move = Math.min(debtors[i].amt, creditors[j].amt);
        transfers.push({
            from: debtors[i].person,
            to: creditors[j].person,
            amount: Math.round(move * 100) / 100
        });
        debtors[i].amt = Math.round((debtors[i].amt - move) * 100) / 100;
        creditors[j].amt = Math.round((creditors[j].amt - move) * 100) / 100;
        if (debtors[i].amt <= 0.01) i++;
        if (creditors[j].amt <= 0.01) j++;
    }

    return transfers;
}

function render() {
    currencySelect.value = store.currency;
    squadMeta.textContent = `${store.friends.length} ${store.friends.length === 1 ? 'member' : 'members'}`;

    const balances = computeNetBalances();
    const transfers = computeTransfers(balances);
    const totalPool = store.expenses.reduce((s, e) => s + e.amount, 0);
    const flatDailyPool = store.expenses
        .filter(e => e.type === 'flatmate')
        .reduce((s, e) => s + e.amount, 0);

    const perShare = store.friends.length ? flatDailyPool / store.friends.length : 0;
    flat3dTotal.textContent = fmt(flatDailyPool);
    flat3dShare.textContent = fmt(perShare);

    if (!store.friends.length) {
        squadCards.innerHTML = '<div class="empty-state">Add friends or flatmates above to start.</div>';
    } else {
        squadCards.innerHTML = store.friends.map((f, idx) => {
            const val = balances[f] || 0;
            const cls = val > 0.01 ? 'pos' : val < -0.01 ? 'neg' : 'zero';
            const statusLabel = val > 0.01 ? `+${fmt(val)} back` : val < -0.01 ? `-${fmt(Math.abs(val))} due` : 'Settled';
            return `
                <div class="friend-box">
                    <div class="friend-head">
                        <div class="friend-identity">
                            <div class="f-avatar" style="background:${colorFor(idx)}">${esc(initials(f))}</div>
                            <div>
                                <div class="f-name">${esc(f)}</div>
                                <div class="f-role">Friend</div>
                            </div>
                        </div>
                        <button type="button" class="x-btn" title="Remove ${esc(f)}" data-remove="${esc(f)}">&times;</button>
                    </div>
                    <div class="f-bal-line">
                        <span class="meta" style="margin:0;">Net Money</span>
                        <span class="${cls}">${statusLabel}</span>
                    </div>
                </div>
            `;
        }).join('');
    }

    const prev = paidBySelect.value;
    paidBySelect.innerHTML = store.friends.map(f => `<option value="${esc(f)}">${esc(f)}</option>`).join('');
    if (store.friends.includes(prev)) paidBySelect.value = prev;

    splitPills.innerHTML = store.friends.map(f => `
        <label class="split-check">
            <input type="checkbox" value="${esc(f)}" checked>
            <span>${esc(f)}</span>
        </label>
    `).join('');

    const filteredExpenses = activeFilter === 'all'
        ? store.expenses
        : store.expenses.filter(e => e.type === activeFilter);

    if (!filteredExpenses.length) {
        expenseList.innerHTML = '<div class="empty-state">No expenses in this view yet.</div>';
    } else {
        expenseList.innerHTML = [...filteredExpenses].reverse().map(exp => {
            const isFlat = exp.type === 'flatmate';
            const badgeClass = isFlat ? 'tag-flat' : 'tag-group';
            const badgeLabel = isFlat ? 'Flatmate 3D' : 'Group';
            return `
                <div class="item-row">
                    <div>
                        <div>
                            <strong>${esc(exp.title)}</strong>
                            <span class="tag-badge ${badgeClass}">${badgeLabel}</span>
                        </div>
                        <div class="meta">Paid by ${esc(exp.paidBy)} &bull; ${esc(exp.date || todayISO())} &bull; Split ${exp.splitWith.length} ways</div>
                    </div>
                    <div style="display:flex;align-items:center;gap:0.55rem;">
                        <strong>${fmt(exp.amount)}</strong>
                        <button type="button" class="btn btn-del" data-del="${exp.id}">Delete</button>
                    </div>
                </div>
            `;
        }).join('');
    }

    totalMoneyVal.textContent = fmt(totalPool);
    flatDailyVal.textContent = fmt(flatDailyPool);
    payoutCountLabel.textContent = `${transfers.length} ${transfers.length === 1 ? 'transfer' : 'transfers'}`;

    if (!transfers.length) {
        settlementList.innerHTML = '<div class="empty-state">All money is settled up!</div>';
    } else {
        settlementList.innerHTML = transfers.map(t => `
            <div class="item-row">
                <div><strong>${esc(t.from)}</strong> &rarr; <strong>${esc(t.to)}</strong></div>
                <span class="pay-chip">${fmt(t.amount)}</span>
            </div>
        `).join('');
    }

    saveStore();
}

// Open 3D Flat Block when selecting Flatmate Daily in form or clicking Flatmate (3D) filter
expenseType.addEventListener('change', () => {
    if (expenseType.value === 'flatmate') {
        open3DFlatBlock();
    }
});

filterTabs.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-filter]');
    if (!btn) return;
    activeFilter = btn.dataset.filter;
    filterTabs.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    if (activeFilter === 'flatmate') {
        open3DFlatBlock();
    }
    render();
});

tilt3dBtn.addEventListener('click', () => {
    flatBlock3d.classList.toggle('tilted');
});

flatBlock3d.addEventListener('click', () => {
    flatBlock3d.classList.toggle('tilted');
});

hide3dBtn.addEventListener('click', () => {
    flat3dStage.classList.remove('active');
});

currencySelect.addEventListener('change', () => {
    store.currency = currencySelect.value;
    render();
});

resetBtn.addEventListener('click', () => {
    if (!confirm('Reset members and sample expenses?')) return;
    store = structuredClone(seed);
    render();
    notify('Reset done');
});

friendForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = friendInput.value.trim();
    if (!name) return;
    if (store.friends.some(f => f.toLowerCase() === name.toLowerCase())) {
        alert('Already in the list.');
        return;
    }
    store.friends.push(name);
    friendInput.value = '';
    render();
});

squadCards.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-remove]');
    if (!btn) return;
    const name = btn.dataset.remove;
    store.friends = store.friends.filter(f => f !== name);
    store.expenses = store.expenses
        .filter(exp => exp.paidBy !== name)
        .map(exp => ({ ...exp, splitWith: exp.splitWith.filter(p => p !== name) }))
        .filter(exp => exp.splitWith.length > 0);
    render();
});

expenseForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const title = expenseTitle.value.trim();
    const type = expenseType.value;
    const date = expenseDate.value || todayISO();
    const amount = parseFloat(expenseAmount.value);
    const paidBy = paidBySelect.value;
    const checked = Array.from(splitPills.querySelectorAll('input:checked')).map(c => c.value);

    if (!title || isNaN(amount) || amount <= 0) return;
    if (!paidBy) {
        alert('Please add at least one friend or flatmate first.');
        return;
    }
    if (!checked.length) {
        alert('Select at least one person to split with.');
        return;
    }

    store.expenses.push({
        id: Date.now(),
        title,
        type,
        date,
        amount,
        paidBy,
        splitWith: checked
    });

    if (type === 'flatmate') {
        open3DFlatBlock();
    }

    expenseTitle.value = '';
    expenseAmount.value = '';
    render();
});

expenseList.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-del]');
    if (!btn) return;
    const id = Number(btn.dataset.del);
    store.expenses = store.expenses.filter(exp => exp.id !== id);
    render();
});

copyBtn.addEventListener('click', () => {
    const bal = computeNetBalances();
    const list = computeTransfers(bal);
    const total = store.expenses.reduce((s, e) => s + e.amount, 0);
    const flatTotal = store.expenses.filter(e => e.type === 'flatmate').reduce((s, e) => s + e.amount, 0);

    const lines = [
        `*Friends & Flatmates Money Summary*`,
        `Total Pool: ${fmt(total)} | Flatmate Daily: ${fmt(flatTotal)}`,
        ``,
        ...(list.length
            ? list.map(t => `• ${t.from} → ${t.to}: ${fmt(t.amount)}`)
            : [`All settled up!`])
    ].join('\n');

    navigator.clipboard.writeText(lines).then(() => notify('Settlement copied!'));
});

render();
    