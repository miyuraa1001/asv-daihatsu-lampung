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
    if (iconEl) {
        if (type === 'success') {
            iconEl.innerHTML = '<i class="fa-solid fa-circle-check text-emerald-400"></i>';
        } else if (type === 'warning') {
            iconEl.innerHTML = '<i class="fa-solid fa-triangle-exclamation text-amber-400"></i>';
        } else {
            iconEl.innerHTML = '<i class="fa-solid fa-circle-info text-astra-400"></i>';
        }
    }

    clearTimeout(toastTimeout);
    toastBox.classList.remove('-translate-y-32');
    toastBox.classList.add('translate-y-0');

    toastTimeout = setTimeout(() => { hideToast(); }, 3500);
}

function hideToast() {
    const toastBox = document.getElementById('toastBox');
    if (toastBox) {
        toastBox.classList.remove('translate-y-0');
        toastBox.classList.add('-translate-y-32');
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

function toggleSidebar() {
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('sidebarOverlay');
    if (!sidebar || !overlay) return;

    const isClosed = sidebar.classList.contains('-translate-x-full');
    if (isClosed) {
        sidebar.classList.remove('-translate-x-full');
        overlay.classList.remove('hidden');
    } else {
        sidebar.classList.add('-translate-x-full');
        overlay.classList.add('hidden');
    }
}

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
                desktopBtns[key].className = "w-full flex items-center space-x-3 px-3 py-3 sm:py-2.5 rounded-xl sm:rounded-lg bg-daihatsu-600 text-white font-medium text-sm transition text-left";
            } else {
                desktopBtns[key].className = "w-full flex items-center space-x-3 px-3 py-3 sm:py-2.5 rounded-xl sm:rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 font-medium text-sm transition text-left";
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

    const sidebar = document.getElementById('sidebar');
    if (sidebar && !sidebar.classList.contains('-translate-x-full')) {
        toggleSidebar();
    }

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
