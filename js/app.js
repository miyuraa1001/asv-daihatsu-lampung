// ============================================================
// APP INITIALIZATION — Bootstrap Aplikasi, Auto-Sync, & Event Global
// ============================================================

// --- INITIALIZATION ---
window.onload = function () {
    // Sinkronisasi otomatis setiap 10 detik hanya jika sudah login, tab aktif, dan tidak sedang membuka modal opname
    setInterval(() => {
        if (document.hidden) return;
        if (!getActiveSessionToken()) return;
        const opnameModal = document.getElementById('opnameModal');
        if (opnameModal && !opnameModal.classList.contains('hidden')) return;

        if (typeof loadLogsFromServer === 'function') {
            loadLogsFromServer(true);
        }
    }, 10000);

    // Cek Sesi Petugas yang Tersimpan (wajib memiliki sessionToken valid)
    const savedUser = localStorage.getItem('asv_active_user');
    let hasValidSession = false;
    if (savedUser) {
        try {
            const parsedUser = JSON.parse(savedUser);
            if (parsedUser && parsedUser.name && parsedUser.sessionToken) {
                updateActiveUserUI(parsedUser);
                closeLoginModal(true);
                hasValidSession = true;
            } else {
                // Sesi lama sebelum upgrade keamanan token -> minta login ulang 1 kali
                localStorage.removeItem('asv_active_user');
                updateActiveUserUI(null);
                openLoginModal();
            }
        } catch (e) {
            localStorage.removeItem('asv_active_user');
            updateActiveUserUI(null);
            openLoginModal();
        }
    } else {
        updateActiveUserUI(null);
        openLoginModal();
    }

    // Cegah tombol Escape menutup modal login jika belum autentikasi
    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') {
            const activeToken = getActiveSessionToken();
            const loginModal = document.getElementById('loginModal');
            if (loginModal && !loginModal.classList.contains('hidden') && !activeToken) {
                e.preventDefault();
                e.stopPropagation();
            }
        }
    });

    // Hanya tarik data dari backend jika sesi sudah terautentikasi
    if (hasValidSession) {
        fetchDataFromBackend();
    }

    renderKPIs();
    renderTable();
    renderHistoryTable();

    const inputEl = document.getElementById('mainBarcodeInput');
    if (inputEl) {
        inputEl.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                triggerOpnameLookup('Manual');
            }
        });
    }
};
