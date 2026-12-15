// Theo dõi trạng thái đơn hàng & thông báo khi đơn đã hoàn thành (dùng chung cho menu.html, index.html, orders.html)
(function () {
    const K_ACTIVE = 'smartnutri_active_orders';
    const K_NOTIFIED = 'smartnutri_done_notified';
    const K_WATCH_MEMBER = 'smartnutri_member_watching';
    const K_TOKEN = 'smartnutri_token';
    const MAX_AGE_MS = 24 * 60 * 60 * 1000; // 24 giờ

    let opts = { pollMember: true, stripId: '', pollMs: 5000 };
    let pollTimer = null;
    let polling = false;
    let memberInitialized = false;
    let latestById = new Map(); // id -> { id, status, completed_at, total_calories, total_price, dismissed }
    let popupQueue = [];
    let popupShowing = false;
    let audioCtx = null;

    function esc(v) {
        return String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    }
    function fmtVnd(v) {
        return Math.round(Number(v) || 0).toLocaleString('vi-VN') + 'đ';
    }
    function fmtTime(iso) {
        if (!iso) return '';
        try { return new Date(iso).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; }
    }
    function lsRead(key, fallback) {
        try {
            const raw = localStorage.getItem(key);
            return raw ? JSON.parse(raw) : fallback;
        } catch (e) { return fallback; }
    }
    function lsWrite(key, val) {
        try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {}
    }
    function getAuthToken() {
        try { return localStorage.getItem(K_TOKEN) || ''; } catch (e) { return ''; }
    }

    // ---------- Lưu trữ đơn đang theo dõi ----------
    function getActiveOrders() {
        const now = Date.now();
        const arr = lsRead(K_ACTIVE, []);
        if (!Array.isArray(arr)) return [];
        const clean = arr.filter(x => x && Number.isInteger(Number(x.id)) && x.token && (now - (Number(x.placedAt) || now)) < MAX_AGE_MS);
        if (clean.length !== arr.length) lsWrite(K_ACTIVE, clean);
        return clean.slice(0, 10);
    }
    function saveActiveOrders(arr) {
        lsWrite(K_ACTIVE, arr.slice(0, 10));
    }

    function getNotifiedSet() {
        const arr = lsRead(K_NOTIFIED, []);
        return new Set(Array.isArray(arr) ? arr.map(Number) : []);
    }
    function markNotified(id) {
        const numId = Number(id);
        const set = getNotifiedSet();
        set.add(numId);
        lsWrite(K_NOTIFIED, [...set].slice(-80));
    }

    function getMemberWatchSet() {
        const arr = lsRead(K_WATCH_MEMBER, []);
        return new Set(Array.isArray(arr) ? arr.map(Number) : []);
    }
    function saveMemberWatchSet(set) {
        lsWrite(K_WATCH_MEMBER, [...set].slice(-30));
    }

    // ---------- Âm thanh chuông nhẹ (Web Audio API, không cần file ngoài) ----------
    function playChime() {
        try {
            const Ctx = window.AudioContext || window.webkitAudioContext;
            if (!Ctx) return;
            if (!audioCtx) audioCtx = new Ctx();
            if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
            const now = audioCtx.currentTime;
            const notes = [523.25, 659.25, 783.99]; // C5 - E5 - G5
            notes.forEach((freq, idx) => {
                const osc = audioCtx.createOscillator();
                const gain = audioCtx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(freq, now + idx * 0.11);
                gain.gain.setValueAtTime(0.001, now + idx * 0.11);
                gain.gain.exponentialRampToValueAtTime(0.14, now + idx * 0.11 + 0.02);
                gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.11 + 0.35);
                osc.connect(gain);
                gain.connect(audioCtx.destination);
                osc.start(now + idx * 0.11);
                osc.stop(now + idx * 0.11 + 0.38);
            });
        } catch (e) {}
    }

    function sendBrowserNotification(order) {
        try {
            if (!('Notification' in window) || Notification.permission !== 'granted') return;
            const body = `Món ăn của bạn đã chuẩn bị xong${order.total_price > 0 ? ' (' + fmtVnd(order.total_price) + ')' : ''}. Mời bạn nhận món!`;
            new Notification(`🎉 Đơn hàng #${order.id} đã hoàn thành!`, {
                body,
                icon: '/icons/icon-192.png',
                tag: 'smartnutri-done-' + order.id
            });
        } catch (e) {}
    }

    // ---------- Popup thông báo hoàn thành ----------
    function ensurePopupDom() {
        if (document.getElementById('sn-done-modal')) return;
        const wrap = document.createElement('div');
        wrap.id = 'sn-done-modal';
        wrap.className = 'hidden fixed inset-0 z-[80] bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4';
        wrap.innerHTML = `
            <div class="bg-white rounded-3xl max-w-sm w-full p-6 sm:p-7 shadow-2xl border-2 border-emerald-500 text-center">
                <div class="w-16 h-16 mx-auto mb-3 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center text-4xl shadow-inner">🎉</div>
                <span class="inline-block px-3 py-1 rounded-full bg-emerald-100 text-emerald-700 text-[11px] font-black uppercase tracking-wide mb-2">Đơn hàng đã hoàn thành</span>
                <h3 id="sn-done-title" class="text-xl font-black text-slate-900">Đơn #-- đã xong!</h3>
                <p id="sn-done-meta" class="text-xs font-bold text-emerald-700 mt-1"></p>
                <p class="text-xs font-semibold text-slate-600 mt-3 leading-relaxed">
                    Món ăn của bạn đã được bếp chuẩn bị xong. Mời bạn nhận món và chúc bạn ngon miệng!
                </p>
                <div class="flex gap-2 mt-5">
                    <a id="sn-done-link" href="orders.html" class="hidden flex-1 py-3.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-extrabold text-xs rounded-xl transition text-center">📦 Xem đơn</a>
                    <button id="sn-done-ok" type="button" class="flex-1 py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs rounded-xl transition shadow-lg shadow-emerald-600/25">Đã hiểu ✓</button>
                </div>
            </div>`;
        document.body.appendChild(wrap);
        wrap.addEventListener('click', e => { if (e.target.id === 'sn-done-modal') closeDonePopup(); });
        document.getElementById('sn-done-ok').addEventListener('click', closeDonePopup);
        document.addEventListener('keydown', e => { if (e.key === 'Escape' && popupShowing) closeDonePopup(); });
    }

    function showNextPopup() {
        if (popupShowing || !popupQueue.length) return;
        ensurePopupDom();
        const order = popupQueue.shift();
        popupShowing = true;

        document.getElementById('sn-done-title').textContent = `Đơn #${order.id} đã hoàn thành!`;
        const parts = [];
        if (order.completed_at) parts.push('Hoàn thành lúc ' + fmtTime(order.completed_at));
        if (Number(order.total_price) > 0) parts.push(fmtVnd(order.total_price));
        if (Number(order.total_calories) > 0) parts.push(Number(order.total_calories).toLocaleString() + ' kcal');
        document.getElementById('sn-done-meta').textContent = parts.join(' · ');

        const onOrdersPage = /\/orders\.html$/i.test(location.pathname);
        const link = document.getElementById('sn-done-link');
        link.classList.toggle('hidden', onOrdersPage || !getAuthToken());

        document.getElementById('sn-done-modal').classList.remove('hidden');
        playChime();
        if (navigator.vibrate) { try { navigator.vibrate([180, 80, 180]); } catch (e) {} }
        sendBrowserNotification(order);
    }

    function closeDonePopup() {
        const modal = document.getElementById('sn-done-modal');
        if (modal) modal.classList.add('hidden');
        popupShowing = false;
        if (popupQueue.length) setTimeout(showNextPopup, 250);
    }

    function triggerCompletedNotification(order) {
        const id = Number(order.id);
        const notified = getNotifiedSet();
        if (notified.has(id)) return;
        markNotified(id);
        popupQueue.push(order);
        showNextPopup();
    }

    // ---------- Thanh trạng thái đơn trực tiếp trên trang đặt hàng (menu.html) ----------
    function renderStrip() {
        if (!opts.stripId) return;
        const box = document.getElementById(opts.stripId);
        if (!box) return;

        const list = [...latestById.values()]
            .filter(o => !o.dismissed)
            .sort((a, b) => Number(b.id) - Number(a.id))
            .slice(0, 3);

        box.classList.toggle('hidden', list.length === 0);
        if (!list.length) {
            box.innerHTML = '';
            return;
        }

        box.innerHTML = list.map(o => {
            const isDone = o.status === 'completed';
            const isPrep = o.status === 'preparing';
            const cls = isDone
                ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                : isPrep
                    ? 'bg-blue-50 border-blue-200 text-blue-950'
                    : 'bg-amber-50 border-amber-200 text-amber-950';
            const icon = isDone ? '✅' : isPrep ? '👨‍🍳' : '⏳';
            const label = isDone
                ? `Đơn #${esc(o.id)} đã hoàn thành! Mời bạn nhận món.`
                : isPrep
                    ? `Đơn #${esc(o.id)} đang được bếp chuẩn bị...`
                    : `Đơn #${esc(o.id)} đã gửi — đang chờ bếp xác nhận`;
            const subParts = [];
            if (Number(o.total_price) > 0) subParts.push(fmtVnd(o.total_price));
            if (isDone && o.completed_at) subParts.push('Xong lúc ' + fmtTime(o.completed_at));
            const sub = subParts.length ? `<span class="text-[11px] font-bold opacity-75 ml-1.5">(${esc(subParts.join(' · '))})</span>` : '';
            return `
                <div class="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl border ${cls} text-xs font-extrabold shadow-sm">
                    <div class="flex items-center gap-2 min-w-0">
                        <span class="text-base shrink-0">${icon}</span>
                        <p class="leading-snug break-words">${label}${sub}</p>
                    </div>
                    <div class="flex items-center gap-1.5 shrink-0">
                        ${getAuthToken() ? `<a href="orders.html" class="px-2.5 py-1 rounded-lg bg-white/80 hover:bg-white text-[11px] font-extrabold border border-black/10 whitespace-nowrap">Chi tiết</a>` : ''}
                        ${isDone ? `<button type="button" onclick="OrderNotify.dismiss(${Number(o.id)})" aria-label="Ẩn thông báo" class="w-7 h-7 rounded-lg hover:bg-black/10 text-xs font-black">✕</button>` : ''}
                    </div>
                </div>`;
        }).join('');
    }

    function dismiss(id) {
        const numId = Number(id);
        const cur = latestById.get(numId);
        if (cur) { cur.dismissed = true; latestById.set(numId, cur); }
        // Bỏ khỏi danh sách theo dõi nếu đã hoàn thành
        const active = getActiveOrders().filter(x => Number(x.id) !== numId);
        saveActiveOrders(active);
        renderStrip();
    }

    // ---------- Xử lý dữ liệu từ server ----------
    function handleGuestOrders(serverOrders, requestedList) {
        const foundMap = new Map(serverOrders.map(o => [Number(o.id), o]));
        const nextActive = [];

        for (const req of requestedList) {
            const id = Number(req.id);
            const srv = foundMap.get(id);
            if (!srv) {
                // Đơn đã bị xóa trên hệ thống -> bỏ theo dõi
                latestById.delete(id);
                continue;
            }
            const prev = latestById.get(id);
            latestById.set(id, { ...srv, dismissed: prev ? prev.dismissed : false });

            if (srv.status === 'completed') {
                triggerCompletedNotification(srv);
                // Không cần tiếp tục poll đơn đã hoàn thành nữa (vẫn giữ trên strip cho tới khi khách bấm ✕ hoặc tải lại trang)
            } else {
                nextActive.push({ ...req, lastStatus: srv.status });
            }
        }
        saveActiveOrders(nextActive);
        renderStrip();
    }

    function ingestMemberOrders(orders) {
        if (!Array.isArray(orders)) return;
        const watchSet = getMemberWatchSet();
        const notifiedSet = getNotifiedSet();
        const activeIds = new Set(getActiveOrders().map(x => Number(x.id)));

        for (const o of orders) {
            const id = Number(o.id);
            if (!Number.isInteger(id)) continue;
            const status = o.status || 'pending';

            if (status === 'completed') {
                if (watchSet.has(id) || activeIds.has(id)) {
                    // Đơn vừa hoàn thành -> thông báo ngay!
                    watchSet.delete(id);
                    const prev = latestById.get(id);
                    latestById.set(id, { ...o, dismissed: prev ? prev.dismissed : false });
                    triggerCompletedNotification(o);
                } else if (!memberInitialized && !notifiedSet.has(id)) {
                    // Đơn đã hoàn thành từ trước khi mở trang -> ghi nhận im lặng, không báo lại lịch sử cũ
                    markNotified(id);
                }
            } else {
                // Đơn đang chờ hoặc đang chuẩn bị -> theo dõi để báo khi xong
                watchSet.add(id);
                const prev = latestById.get(id);
                latestById.set(id, { ...o, dismissed: prev ? prev.dismissed : false });
            }
        }

        // Dọn đơn không còn trong danh sách (vd. admin đã xóa)
        const existingIds = new Set(orders.map(o => Number(o.id)));
        for (const id of [...watchSet]) {
            if (!existingIds.has(id)) {
                watchSet.delete(id);
                latestById.delete(id);
            }
        }

        memberInitialized = true;
        saveMemberWatchSet(watchSet);
        renderStrip();
    }

    async function pollNow() {
        if (polling || document.hidden) return;
        const active = getActiveOrders();
        const token = opts.pollMember ? getAuthToken() : '';
        if (!active.length && !token) return;

        polling = true;
        try {
            if (active.length) {
                const res = await fetch('/api/orders/status', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ orders: active.map(x => ({ id: x.id, token: x.token })) })
                });
                if (res.ok) {
                    const data = await res.json().catch(() => ({}));
                    if (Array.isArray(data.orders)) handleGuestOrders(data.orders, active);
                }
            }

            if (token) {
                const res = await fetch('/api/my-orders', {
                    headers: { Authorization: 'Bearer ' + token }
                });
                if (res.ok) {
                    const orders = await res.json().catch(() => null);
                    if (Array.isArray(orders)) ingestMemberOrders(orders);
                }
            }
        } catch (e) {
            // Mạng tạm gián đoạn -> bỏ qua, lần poll sau thử lại
        } finally {
            polling = false;
        }
    }

    function trackOrder(id, trackToken, totalPrice) {
        const numId = Number(id);
        if (!Number.isInteger(numId) || !trackToken) return;
        const active = getActiveOrders().filter(x => Number(x.id) !== numId);
        active.unshift({ id: numId, token: String(trackToken), placedAt: Date.now(), lastStatus: 'pending', totalPrice: Number(totalPrice) || 0 });
        saveActiveOrders(active);
        latestById.set(numId, { id: numId, status: 'pending', total_price: Number(totalPrice) || 0, dismissed: false });
        renderStrip();

        // Xin quyền thông báo trình duyệt nhẹ nhàng đúng lúc khách vừa đặt món (nếu chưa hỏi)
        try {
            if ('Notification' in window && Notification.permission === 'default') {
                Notification.requestPermission().catch(() => {});
            }
        } catch (e) {}

        startPolling();
    }

    function startPolling() {
        if (pollTimer) return;
        pollTimer = setInterval(pollNow, opts.pollMs || 5000);
    }

    function init(userOpts) {
        opts = Object.assign({ pollMember: true, stripId: '', pollMs: 5000 }, userOpts || {});
        // Hiển thị ngay các đơn vừa đặt trong phiên này trước khi poll về
        for (const a of getActiveOrders()) {
            if (!latestById.has(Number(a.id))) {
                latestById.set(Number(a.id), { id: Number(a.id), status: a.lastStatus || 'pending', total_price: a.totalPrice || 0, dismissed: false });
            }
        }
        renderStrip();
        pollNow();
        startPolling();
        document.addEventListener('visibilitychange', () => {
            if (!document.hidden) pollNow();
        });
    }

    window.OrderNotify = { init, trackOrder, ingestMemberOrders, dismiss, pollNow };
})();
