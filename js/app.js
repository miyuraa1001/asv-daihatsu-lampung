// ============================================================
// APP INITIALIZATION — Bootstrap Aplikasi, Auto-Sync, & Event Global
// ============================================================

// --- INITIALIZATION ---
window.onload = function () {
    // Jalankan sinkronisasi otomatis setiap 8 detik di semua device
    setInterval(() => {
        // Pastikan tidak sedang dalam proses input/scan agar tidak mengganggu user
        if (typeof loadLogsFromServer === 'function') {
            loadLogsFromServer(true); // Parameter true agar berjalan silent tanpa memunculkan toast berlebihan
        }
    }, 10000); // 10000 ms = 10 detik

    // Cek Sesi Petugas yang Tersimpan
    const savedUser = localStorage.getItem('asv_active_user');
    if (savedUser) {
        try {
            updateActiveUserUI(JSON.parse(savedUser));
            closeLoginModal(true);
        } catch (e) {
            localStorage.removeItem('asv_active_user');
            updateActiveUserUI(null);
            openLoginModal();
        }
    } else {
        updateActiveUserUI(null);
        openLoginModal(); // Buka modal login otomatis jika belum ada sesi
    }

    // Cegah tombol Escape menutup modal login jika belum autentikasi
    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') {
            const activeUser = localStorage.getItem('asv_active_user');
            const loginModal = document.getElementById('loginModal');
            if (loginModal && !loginModal.classList.contains('hidden') && !activeUser) {
                e.preventDefault();
                e.stopPropagation();
            }
        }
    });

    fetchDataFromBackend();
    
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
