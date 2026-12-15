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
    const installed = isAppRunningStandalone();

    // 1. Update tombol Install di Sidebar (Desktop)
    const btn = document.getElementById('sidebarPwaInstallBtn');
    const titleEl = document.getElementById('sidebarPwaInstallTitle');
    const descEl = document.getElementById('sidebarPwaInstallDesc');
    const badgeEl = document.getElementById('sidebarPwaInstallBadge');

    if (btn) {
        if (installed) {
            btn.disabled = true;
            btn.className = 'w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-left cursor-default';
            if (titleEl) titleEl.textContent = 'Aplikasi Terinstal';
            if (descEl) descEl.textContent = 'Berjalan dalam mode aplikasi';
            if (badgeEl) {
                badgeEl.textContent = 'Aktif';
                badgeEl.className = 'sidebar-label text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/25 text-emerald-200 shrink-0';
            }
        } else {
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
                badgeEl.className = 'sidebar-label text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/20 text-white shrink-0';
            }
        }
    }

    // 2. Update Kartu PWA di Halaman Pengaturan (Mobile & Desktop)
    const settingsBtn = document.getElementById('settingsPwaInstallBtn');
    const settingsTitle = document.getElementById('settingsPwaInstallTitle');
    const settingsDesc = document.getElementById('settingsPwaInstallDesc');
    const settingsBadge = document.getElementById('settingsPwaStatusBadge');

    if (settingsBtn) {
        if (installed) {
            settingsBtn.disabled = true;
            settingsBtn.className = 'px-4 py-2.5 bg-emerald-500/20 text-emerald-200 border border-emerald-400/30 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 shrink-0 cursor-default';
            settingsBtn.innerHTML = '<i class="fa-solid fa-circle-check"></i> <span>Sudah Terinstal</span>';
            if (settingsTitle) settingsTitle.textContent = 'Aplikasi ASV Terinstal';
            if (settingsDesc) settingsDesc.textContent = 'Anda sedang menjalankan ASV dalam mode aplikasi perangkat.';
            if (settingsBadge) {
                settingsBadge.className = 'inline-flex items-center gap-1.5 text-[11px] bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-0.5 rounded-full font-semibold';
                settingsBadge.innerHTML = '<span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Terinstal';
            }
        } else {
            settingsBtn.disabled = false;
            settingsBtn.className = 'px-4 py-2.5 bg-white hover:bg-slate-100 text-slate-900 font-bold text-xs rounded-xl transition flex items-center justify-center gap-1.5 shadow-sm shrink-0 cursor-pointer';
            settingsBtn.innerHTML = '<i class="fa-solid fa-download text-daihatsu-600"></i> <span>Install Aplikasi</span>';
            if (settingsTitle) settingsTitle.textContent = 'Install Aplikasi ASV';
            if (settingsDesc) {
                settingsDesc.textContent = deferredInstallPrompt
                    ? 'Siap dipasang langsung ke Layar Utama HP atau Desktop Anda.'
                    : 'Pasang di Layar Utama HP atau Desktop untuk akses lebih cepat tanpa browser.';
            }
            if (settingsBadge) {
                settingsBadge.className = 'inline-flex items-center gap-1.5 text-[11px] bg-astra-50 text-astra-700 border border-astra-200 px-2.5 py-0.5 rounded-full font-semibold';
                settingsBadge.innerHTML = '<i class="fa-solid fa-download text-[10px]"></i> Siap Diinstal';
            }
        }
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
