// ============================================================
// PWA INSTALL & SERVICE WORKER — Instalasi Aplikasi Mobile & Desktop
// ============================================================

let deferredInstallPrompt = null;

function isAppRunningStandalone() {
    return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
}

function isIosDevice() {
    return /iphone|ipad|ipod/i.test(window.navigator.userAgent);
}

function updatePwaInstallUI() {
    const btn = document.getElementById('sidebarPwaInstallBtn');
    const titleEl = document.getElementById('sidebarPwaInstallTitle');
    const descEl = document.getElementById('sidebarPwaInstallDesc');
    const badgeEl = document.getElementById('sidebarPwaInstallBadge');
    if (!btn) return;

    if (isAppRunningStandalone()) {
        btn.disabled = true;
        btn.className = 'w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-left cursor-default';
        if (titleEl) titleEl.textContent = 'Aplikasi Terinstal';
        if (descEl) descEl.textContent = 'Berjalan dalam mode aplikasi';
        if (badgeEl) {
            badgeEl.textContent = 'Aktif';
            badgeEl.className = 'text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/25 text-emerald-200 shrink-0';
        }
        return;
    }

    btn.disabled = false;
    btn.className = 'w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl bg-gradient-to-r from-astra-700/80 to-daihatsu-700/80 hover:from-astra-600 hover:to-daihatsu-600 border border-white/15 text-white text-left transition shadow-md cursor-pointer';
    if (titleEl) titleEl.textContent = 'Install Aplikasi ASV';
    if (descEl) {
        descEl.textContent = deferredInstallPrompt
            ? 'Siap dipasang di HP / Desktop'
            : 'Pasang di Layar Utama / Desktop';
    }
    if (badgeEl) {
        badgeEl.textContent = 'Install';
        badgeEl.className = 'text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/20 text-white shrink-0';
    }
}

function showPwaHelpModal(title, message) {
    const modal = document.getElementById('infoModal');
    const titleEl = document.getElementById('infoModalTitle');
    const msgEl = document.getElementById('infoModalMessage');
    if (modal && titleEl && msgEl) {
        titleEl.innerText = title;
        msgEl.innerText = message;
        modal.classList.remove('hidden');
    } else if (typeof showToast === 'function') {
        showToast(title, message, 'info');
    }
}

async function triggerPwaInstall() {
    if (isAppRunningStandalone()) {
        if (typeof showToast === 'function') {
            showToast('Sudah Terinstal', 'Aplikasi ASV sudah berjalan dalam mode aplikasi.', 'info');
        }
        return;
    }

    if (deferredInstallPrompt) {
        try {
            deferredInstallPrompt.prompt();
            const choiceResult = await deferredInstallPrompt.userChoice;
            if (choiceResult && choiceResult.outcome === 'accepted') {
                if (typeof showToast === 'function') {
                    showToast('Menginstal Aplikasi', 'Aplikasi ASV sedang dipasang ke perangkat Anda.', 'success');
                }
            }
            deferredInstallPrompt = null;
            updatePwaInstallUI();
        } catch (err) {
            console.warn('PWA install prompt error:', err);
        }
        return;
    }

    if (isIosDevice()) {
        showPwaHelpModal(
            'Cara Install di iPhone / iPad',
            'Ketuk ikon Bagikan (Share) di bagian bawah Safari, lalu pilih "Tambah ke Layar Utama" (Add to Home Screen).'
        );
    } else {
        showPwaHelpModal(
            'Cara Install Aplikasi ASV',
            'Klik ikon Install di pojok kanan address bar browser (Chrome/Edge), atau buka menu titik tiga browser lalu pilih "Install Aplikasi" / "Tambahkan ke Layar Utama".'
        );
    }
}

window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    updatePwaInstallUI();
});

window.addEventListener('appinstalled', () => {
    deferredInstallPrompt = null;
    updatePwaInstallUI();
    if (typeof showToast === 'function') {
        showToast('Berhasil Terinstal', 'Aplikasi ASV kini tersedia di perangkat Anda!', 'success');
    }
});

if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js')
            .then(() => updatePwaInstallUI())
            .catch((err) => console.warn('Service Worker registration failed:', err));
    });
}
