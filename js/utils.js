// ============================================================
// UTILITIES & UI HELPERS — Helper DOM, Format, Audio, Toast, Navigasi
// ============================================================

function safeSetText(id, text) {
    const el = document.getElementById(id);
    if (el) el.innerText = text;
}

function safeGetValue(id, fallback = '') {
    const el = document.getElementById(id);
    return el ? el.value : fallback;
}

// Sanitasi HTML untuk mencegah Stored XSS pada render tabel & card
function escapeHtml(value) {
    return String(value === null || value === undefined ? '' : value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

// Helper Sesi Autentikasi & Header API
function getActiveSessionToken() {
    try {
        const raw = localStorage.getItem('asv_active_user');
        if (!raw) return '';
        const parsed = JSON.parse(raw);
        return parsed && parsed.sessionToken ? String(parsed.sessionToken) : '';
    } catch (e) {
        return '';
    }
}

function getAuthHeaders(includeJson = true) {
    const headers = {};
    if (includeJson) headers['Content-Type'] = 'application/json';
    const token = getActiveSessionToken();
    if (token) headers['X-ASV-Session'] = token;
    return headers;
}

function requireAuthSession() {
    const token = getActiveSessionToken();
    if (!token) {
        localStorage.removeItem('asv_active_user');
        if (typeof updateActiveUserUI === 'function') updateActiveUserUI(null);
        showToast('Sesi Diperlukan', 'Silakan masuk/login terlebih dahulu.', 'warning');
        if (typeof openLoginModal === 'function') openLoginModal();
        return false;
    }
    return true;
}

function handleUnauthorizedResponse(status) {
    if (status === 401) {
        localStorage.removeItem('asv_active_user');
        if (typeof updateActiveUserUI === 'function') updateActiveUserUI(null);
        showToast('Sesi Berakhir', 'Sesi login Anda telah habis. Silakan masuk kembali.', 'warning');
        if (typeof openLoginModal === 'function') openLoginModal();
        return true;
    }
    return false;
}

// Buka modal opname secara aman dari tabel tanpa menyisipkan JSON mentah di onclick
function openOpnameById(assetId, subNumber = '0', method = 'Manual') {
    const targetId = String(assetId || '').trim().toLowerCase();
    const targetSub = String(subNumber !== undefined && subNumber !== '' ? subNumber : '0').trim().toLowerCase();
    const found = assets.find(a => {
        const aId = String(a.id || a['ID Asset'] || '').trim().toLowerCase();
        const aSub = String(a.subNumber !== undefined && a.subNumber !== '' ? a.subNumber : (a['Sub-Number'] || '0')).trim().toLowerCase();
        return aId === targetId && aSub === targetSub;
    }) || assets.find(a => String(a.id || a['ID Asset'] || '').trim().toLowerCase() === targetId);

    if (!found) {
        showToast('Aset Tidak Ditemukan', `Data aset ${assetId} tidak ditemukan.`, 'warning');
        return;
    }
    openOpnameModal(found, method);
}

// Format Tanggal Display (Konversi mm/dd/yyyy dari Spreadsheet menjadi dd.mm.yyyy)
function formatDisplayDate(dateInput) {
    if (!dateInput) return "-";
    let str = String(dateInput).trim();
    
    // Jika ada waktu GMT / 00:00:00, potong ambil tanggalnya saja
    if (str.includes("GMT") || str.includes("00:00:00")) {
        str = str.split("00:00:00")[0].trim();
    }

    // Jika formatnya sudah Date object atau string tanggal standar
    let d = new Date(str);
    if (!isNaN(d.getTime())) {
        let day = String(d.getDate()).padStart(2, '0');
        let month = String(d.getMonth() + 1).padStart(2, '0');
        let year = d.getFullYear();
        return `${day}.${month}.${year}`;
    }
    
    return str.replace(/\//g, '.');
}

// Fungsi khusus untuk menangani Waktu Scan agar tidak berubah jadi tahun
function formatDisplayTime(timeInput) {
    if (!timeInput) return "-";
    let str = String(timeInput).trim();
    
    // Jika waktu dari spreadsheet berupa format ISO / Date object aneh
    if (str.includes("GMT") || str.includes("T") || str.length > 10) {
        let d = new Date(str);
        if (!isNaN(d.getTime())) {
            let hours = String(d.getHours()).padStart(2, '0');
            let mins = String(d.getMinutes()).padStart(2, '0');
            let secs = String(d.getSeconds()).padStart(2, '0');
            return `${hours}:${mins}:${secs}`;
        }
    }
    
    // Jika sudah berbentuk string jam (contoh: 14.54.57 atau 14:54:57), rapikan pemisahnya jadi titik dua
    return str.replace(/[.]/g, ':');
}

// --- AUDIO FEEDBACK ---
function playBeepSound(type = 'success') {
    try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.connect(gain);
        gain.connect(ctx.destination);

        if (type === 'success') {
            osc.type = 'sine';
            osc.frequency.setValueAtTime(880, ctx.currentTime);
            gain.gain.setValueAtTime(0.15, ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.15);
            osc.start(ctx.currentTime);
            osc.stop(ctx.currentTime + 0.15);
        } else {
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(300, ctx.currentTime);
            gain.gain.setValueAtTime(0.2, ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);
            osc.start(ctx.currentTime);
            osc.stop(ctx.currentTime + 0.3);
        }
    } catch (e) {}
}

// --- UI UTILITIES & TOASTS ---
function showToast(title, message, type = 'success') {
    const toastBox = document.getElementById('toastBox');
    if (!toastBox) return;

    safeSetText('toastTitle', title);
    safeSetText('toastMessage', message);

    const iconEl = document.getElementById('toastIcon');
    const contentEl = document.getElementById('toastContent');
    if (iconEl) {
        if (type === 'success') {
            iconEl.className = 'w-7 h-7 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 text-xs';
            iconEl.innerHTML = '<i class="fa-solid fa-circle-check"></i>';
            if (contentEl) contentEl.className = 'pointer-events-auto bg-white/95 backdrop-blur-md text-slate-800 px-3 py-2 rounded-2xl shadow-xl shadow-slate-900/15 flex items-center gap-2.5 border border-emerald-200/80';
        } else if (type === 'warning') {
            iconEl.className = 'w-7 h-7 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0 text-xs';
            iconEl.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i>';
            if (contentEl) contentEl.className = 'pointer-events-auto bg-white/95 backdrop-blur-md text-slate-800 px-3 py-2 rounded-2xl shadow-xl shadow-slate-900/15 flex items-center gap-2.5 border border-amber-200/80';
        } else if (type === 'error') {
            iconEl.className = 'w-7 h-7 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0 text-xs';
            iconEl.innerHTML = '<i class="fa-solid fa-circle-xmark"></i>';
            if (contentEl) contentEl.className = 'pointer-events-auto bg-white/95 backdrop-blur-md text-slate-800 px-3 py-2 rounded-2xl shadow-xl shadow-slate-900/15 flex items-center gap-2.5 border border-rose-200/80';
        } else {
            iconEl.className = 'w-7 h-7 rounded-xl bg-astra-50 text-astra-600 flex items-center justify-center shrink-0 text-xs';
            iconEl.innerHTML = '<i class="fa-solid fa-circle-info"></i>';
            if (contentEl) contentEl.className = 'pointer-events-auto bg-white/95 backdrop-blur-md text-slate-800 px-3 py-2 rounded-2xl shadow-xl shadow-slate-900/15 flex items-center gap-2.5 border border-sky-200/80';
        }
    }

    clearTimeout(toastTimeout);
    toastBox.classList.remove('invisible', 'opacity-0', '-translate-y-4');
    toastBox.classList.add('visible', 'opacity-100', 'translate-y-0');
    if (contentEl) {
        contentEl.classList.remove('pointer-events-none');
        contentEl.classList.add('pointer-events-auto');
    }

    const duration = type === 'info' ? 2400 : 3000;
    toastTimeout = setTimeout(() => { hideToast(); }, duration);
}

function hideToast() {
    const toastBox = document.getElementById('toastBox');
    const contentEl = document.getElementById('toastContent');
    if (contentEl) {
        contentEl.classList.remove('pointer-events-auto');
        contentEl.classList.add('pointer-events-none');
    }
    if (toastBox) {
        toastBox.classList.remove('visible', 'opacity-100', 'translate-y-0');
        toastBox.classList.add('invisible', 'opacity-0', '-translate-y-4');
    }
}

function showInfoModal(title, message) {
    safeSetText('infoModalTitle', title || 'Informasi');
    safeSetText('infoModalMessage', message || '');
    const modal = document.getElementById('infoModal');
    if (modal) modal.classList.remove('hidden');
}

function closeInfoModal() {
    const modal = document.getElementById('infoModal');
    if (modal) modal.classList.add('hidden');
}

function askConfirm(title, message, callback) {
    safeSetText('confirmModalTitle', title);
    safeSetText('confirmModalMessage', message);
    pendingConfirmCallback = callback;
    const modal = document.getElementById('confirmModal');
    if (modal) modal.classList.remove('hidden');
}

function closeConfirmModal(accepted) {
    const modal = document.getElementById('confirmModal');
    if (modal) modal.classList.add('hidden');
}

function executePendingConfirmAction() {
    closeConfirmModal(true);
    if (typeof pendingConfirmCallback === 'function') {
        pendingConfirmCallback();
        pendingConfirmCallback = null;
    }
}

function setDesktopSidebarState(isCollapsed) {
    const icon = document.getElementById('sidebarToggleIcon');
    if (isCollapsed) {
        document.body.classList.add('sidebar-collapsed');
        document.body.classList.remove('sidebar-expanded');
        if (icon) icon.className = 'fa-solid fa-angles-right text-sm';
    } else {
        document.body.classList.remove('sidebar-collapsed');
        document.body.classList.add('sidebar-expanded');
        if (icon) icon.className = 'fa-solid fa-angles-left text-sm';
    }
    try {
        localStorage.setItem('asv_sidebar_collapsed', isCollapsed ? 'true' : 'false');
    } catch (e) {}
}

let sidebarAnimTimer = null;

function toggleSidebar() {
    document.body.classList.add('sidebar-animating');
    clearTimeout(sidebarAnimTimer);
    sidebarAnimTimer = setTimeout(() => {
        document.body.classList.remove('sidebar-animating');
    }, 220);

    const isCurrentlyCollapsed = document.body.classList.contains('sidebar-collapsed');
    setDesktopSidebarState(!isCurrentlyCollapsed);
}

// Inisialisasi state sidebar desktop tersimpan (default: collapsed mini rail)
(function initDesktopSidebarState() {
    const saved = localStorage.getItem('asv_sidebar_collapsed');
    const shouldCollapse = saved === null ? true : saved === 'true';
    setDesktopSidebarState(shouldCollapse);
})();

function switchView(viewName) {
    const views = {
        dashboard: document.getElementById('dashboardView'),
        masterdata: document.getElementById('masterDataView'),
        history: document.getElementById('auditHistoryView'),
        recap: document.getElementById('recapView'),
        settings: document.getElementById('settingsView'),
        scannedAssetView: document.getElementById('scannedAssetView') // ID wadah halaman khusus
    };

    const desktopBtns = {
        dashboard: document.getElementById('navBtnDashboard'),
        masterdata: document.getElementById('navBtnMasterData'),
        history: document.getElementById('navBtnHistory'),
        recap: document.getElementById('navBtnRecap'),
        settings: document.getElementById('navBtnSettings')
    };

    const mobileBtns = {
        dashboard: document.getElementById('mobileNavDashboard'),
        masterdata: document.getElementById('mobileNavMasterData'),
        history: document.getElementById('mobileNavHistory'),
        recap: document.getElementById('mobileNavRecap')
    };

    Object.keys(views).forEach(key => {
        if (views[key]) {
            if (key === viewName) views[key].classList.remove('hidden');
            else views[key].classList.add('hidden');
        }
    });

    Object.keys(desktopBtns).forEach(key => {
        if (desktopBtns[key]) {
            if (key === viewName) {
                desktopBtns[key].className = "sidebar-nav-btn w-full flex items-center gap-3 px-3 py-2.5 rounded-xl bg-daihatsu-600/20 text-daihatsu-400 border border-daihatsu-500/30 font-semibold text-sm transition text-left";
            } else {
                desktopBtns[key].className = "sidebar-nav-btn w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800/80 border border-transparent font-medium text-sm transition text-left";
            }
        }
    });

    Object.keys(mobileBtns).forEach(key => {
        if (mobileBtns[key]) {
            if (key === viewName) {
                mobileBtns[key].className = "flex flex-col items-center justify-center py-1 px-2 text-daihatsu-600 font-bold transition";
            } else {
                mobileBtns[key].className = "flex flex-col items-center justify-center py-1 px-2 text-slate-400 font-medium transition";
            }
        }
    });

    const mobileSettingsBtn = document.getElementById('mobileSettingsBtn');
    if (mobileSettingsBtn) {
        if (viewName === 'settings') {
            mobileSettingsBtn.className = "sm:hidden p-2 rounded-xl bg-daihatsu-600 text-white border border-daihatsu-600 transition focus:outline-none shrink-0 shadow-xs";
        } else {
            mobileSettingsBtn.className = "sm:hidden p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 transition focus:outline-none shrink-0";
        }
    }

    const titleMap = {
        dashboard: "Stock Opname",
        masterdata: "Daftar Aset ",
        history: "Riwayat Scan ",
        recap: "Rekap Aset & Ruangan",
        settings: "Pengaturan"
    };
    safeSetText('headerViewTitle', titleMap[viewName] || "Stock Opname");

    if (viewName === 'dashboard') renderKPIs();
    if (viewName === 'masterdata') {
        // Jika masuk lewat sidebar secara manual, reset filter status ke ALL
        // Tapi jika diklik dari kartu dashboard, biarkan status filternya sesuai pilihan kartu
        renderTable();
    }
    if (viewName === 'history') renderHistoryTable();
    if (viewName === 'recap') renderRecapView();
    if (viewName === 'scannedAssetView') renderDynamicFilteredTable();
}

function onBranchChange() {
    currentPage = 1;
    renderKPIs();
    renderTable();
    renderHistoryTable();
    renderRecapView();
}

function saveSheetsUrl(url) {
    googleSheetsWebhookUrl = url.trim();
    localStorage.setItem('app_sheets_url', googleSheetsWebhookUrl);
    if (googleSheetsWebhookUrl) {
        showToast('URL Google Sheets Tersimpan', 'Sistem akan mengirimkan data scan ke URL ini.', 'success');
    }
}

function updateAuditorName(name) {
    safeSetText('sidebarAuditorName', name || 'Petugas Audit');
}
