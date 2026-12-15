// ============================================================
// AUTHENTICATION — Login, Logout, Sesi Petugas, & Ubah Kata Sandi
// ============================================================

// Buka Modal Login & Auto-fill NPK jika "Ingat NPK Saya" aktif (tanpa menyimpan password plaintext)
function openLoginModal() {
    const modal = document.getElementById('loginModal');
    if (modal) modal.classList.remove('hidden');

    // Bersihkan sisa penyimpanan password plaintext lama demi keamanan
    localStorage.removeItem('asv_remember_pass');

    const savedUser = localStorage.getItem('asv_remember_user');
    const rememberCheckbox = document.getElementById('rememberMe');
    const usernameInput = document.getElementById('loginUsername');
    const passwordInput = document.getElementById('loginPassword');

    if (savedUser && usernameInput) usernameInput.value = savedUser;
    if (passwordInput) passwordInput.value = '';
    if (savedUser && rememberCheckbox) rememberCheckbox.checked = true;

    setTimeout(() => {
        if (usernameInput && !usernameInput.value) {
            usernameInput.focus();
        } else if (passwordInput && !passwordInput.value) {
            passwordInput.focus();
        }
    }, 100);
}

function closeLoginModal(force = false) {
    const activeUser = localStorage.getItem('asv_active_user');
    // Jika belum login dan bukan dipanggil setelah autentikasi sukses (force), modal tidak boleh ditutup
    if (!activeUser && !force) {
        showToast('Login Diperlukan', 'Harap masukkan NPK dan Kata Sandi untuk mengakses sistem.', 'warning');
        return;
    }
    const modal = document.getElementById('loginModal');
    if (modal) modal.classList.add('hidden');
}

// Toggle Lihat / Sembunyikan Password
function togglePasswordVisibility() {
    const pwdInput = document.getElementById('loginPassword');
    const icon = document.getElementById('togglePasswordIcon') || document.getElementById('passwordToggleIcon');
    if (!pwdInput || !icon) return;

    if (pwdInput.type === 'password') {
        pwdInput.type = 'text';
        icon.className = 'fa-solid fa-eye-slash';
    } else {
        pwdInput.type = 'password';
        icon.className = 'fa-solid fa-eye';
    }
}

function handleLoginSubmit(e) {
    e.preventDefault();

    const username = safeGetValue('loginUsername').trim();
    const password = safeGetValue('loginPassword').trim();
    const rememberMe = document.getElementById('rememberMe')?.checked;
    const submitBtn = document.getElementById('btnLoginSubmit');

    if (!username || !password) {
        showToast('Gagal Masuk', 'Harap isi NPK dan Kata Sandi.', 'warning');
        return;
    }

    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = `<i class="fa-solid fa-spinner animate-spin mr-1"></i> Memverifikasi...`;
    }

    fetch(PROXY_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            action: "checkLogin",
            username: username,
            password: password
        })
    })
    .then(res => res.json())
    .then(response => {
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = `<i class="fa-solid fa-right-to-bracket"></i> <span>Masuk ke Sistem</span>`;
        }

        if (response && response.success) {
            // Logika "Ingat NPK Saya": Hanya simpan NPK, jangan pernah simpan password plaintext di localStorage
            localStorage.removeItem('asv_remember_pass');
            if (rememberMe) {
                localStorage.setItem('asv_remember_user', username);
            } else {
                localStorage.removeItem('asv_remember_user');
            }

            const currentUser = {
                name: response.user.nama,
                npk: response.user.npk,
                sessionToken: response.sessionToken || '',
                loginTime: new Date().toISOString()
            };

            localStorage.setItem('asv_active_user', JSON.stringify(currentUser));
            updateActiveUserUI(currentUser);

            closeLoginModal(true);
            if (typeof playBeepSound === 'function') playBeepSound('success');
            showToast('Berhasil Masuk', `Selamat datang, ${response.user.nama}!`, 'success');

            // Muat data dari server setelah login berhasil
            if (typeof fetchDataFromBackend === 'function') {
                fetchDataFromBackend();
            }

        } else {
            if (typeof playBeepSound === 'function') playBeepSound('error');
            showToast('Akses Ditolak', response ? response.message : 'NPK atau Kata Sandi salah.', 'error');
        }
    })
    .catch(err => {
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = `<i class="fa-solid fa-right-to-bracket"></i> <span>Masuk ke Sistem</span>`;
        }
        showToast('Kesalahan Sistem', 'Gagal terhubung ke database server.', 'error');
    });
}

function updateActiveUserUI(userData) {
    const sidebarNameEl = document.getElementById('sidebarAuditorName');
    const sidebarRoleEl = document.getElementById('sidebarAuditorRole');
    const sidebarAuthBtn = document.getElementById('sidebarAuthBtn');
    const sidebarAvatar = document.getElementById('sidebarUserAvatar');
    const profileNameEl = document.getElementById('profileNameDisplay');
    const profileRoleEl = document.getElementById('profileRoleDisplay');
    const profileBranchEl = document.getElementById('profileBranchDisplay');
    const sessionStatusBadge = document.getElementById('sessionStatusBadge');
    const settingsAuthBtn = document.getElementById('settingsAuthBtn');
    const settingsProfileAvatar = document.getElementById('settingsProfileAvatar');

    if (!userData || !userData.name) {
        // Tampilan saat Belum Login
        if (sidebarNameEl) sidebarNameEl.textContent = 'Belum Login';
        if (sidebarRoleEl) sidebarRoleEl.textContent = 'Silakan Masuk';
        if (sidebarAvatar) {
            sidebarAvatar.textContent = '--';
            sidebarAvatar.className = 'w-9 h-9 rounded-xl bg-slate-700 flex items-center justify-center font-bold text-xs text-white shrink-0 shadow-xs';
        }
        if (sidebarAuthBtn) {
            sidebarAuthBtn.className = 'mt-1.5 text-emerald-400 hover:text-emerald-300 font-semibold text-[11px] flex items-center gap-1 transition';
            sidebarAuthBtn.innerHTML = '<i class="fa-solid fa-right-to-bracket text-[10px]"></i> <span>Masuk / Login</span>';
        }
        const statusDot = document.getElementById('sidebarStatusDot');
        const compactStatusBtn = document.getElementById('sidebarCompactStatusBtn');
        const compactAuthBtn = document.getElementById('sidebarCompactAuthBtn');
        if (statusDot) statusDot.className = 'w-2.5 h-2.5 rounded-full bg-slate-500';
        if (compactStatusBtn) compactStatusBtn.title = 'Belum Login';
        if (compactAuthBtn) {
            compactAuthBtn.title = 'Masuk / Login';
            compactAuthBtn.className = 'w-11 h-11 rounded-2xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/20 text-emerald-400 hover:text-emerald-300 flex items-center justify-center transition cursor-pointer';
            compactAuthBtn.innerHTML = '<i class="fa-solid fa-right-to-bracket text-base"></i>';
        }

        if (profileNameEl) profileNameEl.textContent = 'Belum Login';
        if (profileRoleEl) profileRoleEl.textContent = 'Akses Belum Terautentikasi';
        if (profileBranchEl) {
            profileBranchEl.textContent = 'Sesi Tidak Aktif';
            profileBranchEl.className = 'inline-block mt-1 text-[10px] bg-slate-100 text-slate-600 border border-slate-200 px-2 py-0.5 rounded font-mono font-medium';
        }
        if (sessionStatusBadge) {
            sessionStatusBadge.className = 'inline-flex items-center gap-1.5 text-[11px] bg-slate-100 text-slate-600 border border-slate-200 px-2.5 py-0.5 rounded-full font-semibold';
            sessionStatusBadge.innerHTML = '<span class="w-1.5 h-1.5 rounded-full bg-slate-400"></span> Belum Login';
        }
        if (settingsAuthBtn) {
            settingsAuthBtn.className = 'px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl transition flex items-center justify-center gap-1.5 shadow-2xs shrink-0';
            settingsAuthBtn.innerHTML = '<i class="fa-solid fa-right-to-bracket"></i> <span>Masuk / Login</span>';
        }
        if (settingsProfileAvatar) {
            settingsProfileAvatar.className = 'w-12 h-12 rounded-2xl bg-slate-700 text-white flex items-center justify-center font-black text-lg shadow-md shrink-0';
            settingsProfileAvatar.innerHTML = '<i class="fa-solid fa-user-slash"></i>';
        }
        return;
    }

    // Tampilan saat Berhasil Login
    if (sidebarNameEl) sidebarNameEl.textContent = userData.name;
    if (sidebarRoleEl) sidebarRoleEl.textContent = userData.npk ? `NPK: ${userData.npk}` : 'Petugas Internal Audit';

    const initials = userData.name.split(' ').filter(Boolean).map(n => n[0]).slice(0, 2).join('').toUpperCase() || 'AD';
    if (sidebarAvatar) {
        sidebarAvatar.textContent = initials;
        sidebarAvatar.className = 'w-9 h-9 rounded-xl bg-astra-600 flex items-center justify-center font-bold text-xs text-white shrink-0 shadow-xs';
    }
    if (sidebarAuthBtn) {
        sidebarAuthBtn.className = 'mt-1.5 text-rose-400 hover:text-rose-300 font-semibold text-[11px] flex items-center gap-1 transition';
        sidebarAuthBtn.innerHTML = '<i class="fa-solid fa-right-from-bracket text-[10px]"></i> <span>Keluar / Logout</span>';
    }
    const statusDotActive = document.getElementById('sidebarStatusDot');
    const compactStatusBtnActive = document.getElementById('sidebarCompactStatusBtn');
    const compactAuthBtnActive = document.getElementById('sidebarCompactAuthBtn');
    if (statusDotActive) statusDotActive.className = 'w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.7)]';
    if (compactStatusBtnActive) compactStatusBtnActive.title = `${userData.name}${userData.npk ? ' (NPK: ' + userData.npk + ')' : ''}`;
    if (compactAuthBtnActive) {
        compactAuthBtnActive.title = 'Keluar / Logout';
        compactAuthBtnActive.className = 'w-11 h-11 rounded-2xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/20 text-rose-400 hover:text-rose-300 flex items-center justify-center transition cursor-pointer';
        compactAuthBtnActive.innerHTML = '<i class="fa-solid fa-right-from-bracket text-base"></i>';
    }

    if (profileNameEl) profileNameEl.textContent = userData.name;
    if (profileRoleEl) profileRoleEl.textContent = userData.npk ? `Petugas Internal Audit (NPK: ${userData.npk})` : 'Petugas Internal Audit / Control';
    if (profileBranchEl) {
        profileBranchEl.textContent = 'Akses Terverifikasi';
        profileBranchEl.className = 'inline-block mt-1 text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded font-mono font-medium';
    }
    if (sessionStatusBadge) {
        sessionStatusBadge.className = 'inline-flex items-center gap-1.5 text-[11px] bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-0.5 rounded-full font-semibold';
        sessionStatusBadge.innerHTML = '<span class="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span> Sesi Aktif';
    }
    if (settingsAuthBtn) {
        settingsAuthBtn.className = 'px-4 py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-600 font-bold text-xs rounded-xl transition flex items-center justify-center gap-1.5 shadow-2xs shrink-0';
        settingsAuthBtn.innerHTML = '<i class="fa-solid fa-right-from-bracket"></i> <span>Keluar / Logout</span>';
    }
    if (settingsProfileAvatar) {
        settingsProfileAvatar.className = 'w-12 h-12 rounded-2xl bg-gradient-to-br from-astra-600 to-daihatsu-700 text-white flex items-center justify-center font-black text-lg shadow-md shrink-0';
        settingsProfileAvatar.innerHTML = '<i class="fa-solid fa-user-tie"></i>';
    }
}

function handleAuthAction() {
    const savedUser = localStorage.getItem('asv_active_user');
    if (savedUser) {
        handleLogout();
    } else {
        openLoginModal();
    }
}

// Fungsi Logout
function handleLogout() {
    askConfirm(
        'Konfirmasi Keluar',
        'Apakah Anda yakin ingin mengakhiri sesi petugas saat ini?',
        function () {
            // Hapus sesi user aktif dari browser
            localStorage.removeItem('asv_active_user');
            updateActiveUserUI(null);
            showToast('Sesi Berakhir', 'Anda telah keluar. Silakan login kembali.', 'info');
            openLoginModal();
        }
    );
}

function handleChangePasswordSubmit(e) {
    e.preventDefault();

    const oldPassword = safeGetValue('oldPasswordInput').trim();
    const newPassword = safeGetValue('newPasswordInput').trim();
    const submitBtn = document.getElementById('btnUpdatePass');

    const activeUserStr = localStorage.getItem('asv_active_user');
    if (!activeUserStr) {
        showToast('Gagal', 'Sesi login tidak ditemukan. Silakan login ulang.', 'error');
        return;
    }
    const currentUser = JSON.parse(activeUserStr);

    if (!oldPassword || !newPassword) {
        showToast('Input Kosong', 'Harap isi sandi lama dan sandi baru.', 'warning');
        return;
    }

    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = `<i class="fa-solid fa-spinner animate-spin mr-1"></i> Menyimpan...`;
    }

    fetch(PROXY_API_URL, {
        method: 'POST',
        headers: getAuthHeaders(true),
        body: JSON.stringify({
            action: "updatePassword",
            npk: currentUser.npk,
            oldPassword: oldPassword,
            newPassword: newPassword
        })
    })
    .then(res => {
        if (handleUnauthorizedResponse(res.status)) return null;
        return res.json();
    })
    .then(res => {
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = `<i class="fa-solid fa-check"></i> <span>Simpan Kata Sandi Baru</span>`;
        }
        if (!res) return;

        if (res && res.success) {
            showToast('Berhasil!', res.message, 'success');
            playBeepSound('success');
            document.getElementById('oldPasswordInput').value = '';
            document.getElementById('newPasswordInput').value = '';
        } else {
            showToast('Gagal Ubah Sandi', res.message || 'Sandi lama tidak sesuai.', 'error');
            playBeepSound('error');
        }
    })
    .catch(err => {
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = `<i class="fa-solid fa-check"></i> <span>Simpan Kata Sandi Baru</span>`;
        }
        showToast('Koneksi Gagal', 'Tidak dapat terhubung ke server.', 'warning');
    });
}

function toggleCustomPasswordVisibility(inputId, iconId) {
    const inputField = document.getElementById(inputId);
    const iconEl = document.getElementById(iconId);
    if (!inputField || !iconEl) return;

    if (inputField.type === 'password') {
        inputField.type = 'text';
        iconEl.className = 'fa-solid fa-eye-slash text-xs';
    } else {
        inputField.type = 'password';
        iconEl.className = 'fa-solid fa-eye text-xs';
    }
}
