(() => {
    const { CLIENT_BASE } = window.SiTAApi;
    const { showAlert, setButtonLoading } = window.SiTAUi;

    const ROLE_CONFIG = {
        MAHASISWA: {
            label: 'NIM Mahasiswa',
            name: 'nim',
            placeholder: 'Contoh: 20260011',
            maxLength: 20,
            pattern: '^[A-Za-z0-9]+$',
            feedback: 'NIM wajib diisi (huruf/angka, maksimal 20 karakter).',
            guideHtml: 'Masukkan <strong>NIM</strong> dan password Anda untuk melihat kuota dosen dan mengajukan judul.',
            buttonText: 'Masuk sebagai Mahasiswa',
        },
        KAPRODI: {
            label: 'NIP/NIDN Kaprodi',
            name: 'nip_nidn',
            placeholder: 'Masukkan NIP atau NIDN',
            maxLength: 30,
            pattern: '^[A-Za-z0-9]+$',
            feedback: 'NIP/NIDN Kaprodi wajib diisi (huruf/angka, maksimal 30 karakter).',
            guideHtml: 'Gunakan <strong>NIP/NIDN</strong> dan password Kaprodi untuk mengelola kuota dan persetujuan.',
            buttonText: 'Masuk sebagai Kaprodi',
        },
    };

    const form = document.getElementById('loginForm');
    const alertHost = document.getElementById('loginAlert');
    const identifierInput = document.getElementById('identifier');
    const identifierLabel = document.getElementById('identifierLabel');
    const identifierFeedback = document.getElementById('identifierFeedback');
    const passwordInput = document.getElementById('password');
    const togglePasswordBtn = document.getElementById('togglePasswordBtn');
    const roleGuide = document.getElementById('loginRoleGuide');
    const loginButton = document.getElementById('loginButton');
    const roleButtons = document.querySelectorAll('.sita-role-btn');

    let activeLoginType = 'MAHASISWA';

    function applyRoleMode(loginType) {
        if (!ROLE_CONFIG[loginType]) {
            return;
        }
        activeLoginType = loginType;
        const cfg = ROLE_CONFIG[loginType];

        roleButtons.forEach((btn) => {
            const isSelected = btn.dataset.loginType === loginType;
            btn.classList.toggle('active', isSelected);
            btn.setAttribute('aria-selected', isSelected ? 'true' : 'false');
        });

        identifierLabel.textContent = cfg.label;
        identifierInput.name = cfg.name;
        identifierInput.placeholder = cfg.placeholder;
        identifierInput.maxLength = cfg.maxLength;
        identifierInput.setAttribute('pattern', cfg.pattern);
        identifierFeedback.textContent = cfg.feedback;
        roleGuide.innerHTML = cfg.guideHtml;
        loginButton.textContent = cfg.buttonText;

        form.classList.remove('was-validated');
        showAlert(alertHost, '');
    }

    function handleQueryReason() {
        const params = new URLSearchParams(window.location.search);
        const reason = params.get('reason');
        if (reason === 'expired') {
            showAlert(alertHost, 'Sesi Anda telah berakhir. Silakan login kembali.', 'warning');
        } else if (reason === 'logout') {
            showAlert(alertHost, 'Anda telah berhasil logout.', 'success');
        } else if (reason === 'forbidden') {
            showAlert(alertHost, 'Akses ditolak. Silakan login dengan akun yang sesuai.', 'warning');
        }
    }

    function routeAuthenticatedUser(user) {
        if (!user) {
            return;
        }
        if (user.role === 'MAHASISWA') {
            window.location.href = `${CLIENT_BASE}/mahasiswa/index.html`;
            return;
        }
        if (user.role === 'KAPRODI') {
            window.location.href = `${CLIENT_BASE}/kaprodi/index.html`;
        }
    }

    async function checkExistingSession() {
        try {
            const response = await window.SiTAApi.get('/auth/me', { skipAuthRedirect: true });
            routeAuthenticatedUser(response.data);
        } catch (_notLoggedIn) {
            // Belum login; tampilkan form login normal.
        }
    }

    roleButtons.forEach((btn) => {
        btn.addEventListener('click', () => {
            applyRoleMode(btn.dataset.loginType);
            identifierInput.value = '';
            identifierInput.focus();
        });
    });

    togglePasswordBtn.addEventListener('click', () => {
        const isHidden = passwordInput.type === 'password';
        passwordInput.type = isHidden ? 'text' : 'password';
        togglePasswordBtn.textContent = isHidden ? 'Sembunyikan' : 'Tampilkan';
    });

    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        showAlert(alertHost, '');

        if (!form.checkValidity()) {
            form.classList.add('was-validated');
            return;
        }

        const identifier = identifierInput.value.trim();
        const password = passwordInput.value;

        const payload = activeLoginType === 'MAHASISWA'
            ? { login_type: 'MAHASISWA', nim: identifier, password }
            : { login_type: 'KAPRODI', nip_nidn: identifier, password };

        setButtonLoading(loginButton, true, 'Memeriksa...');
        try {
            const response = await window.SiTAApi.post(
                '/auth/login',
                payload,
                { skipAuthRedirect: true }
            );
            routeAuthenticatedUser(response.data);
        } catch (error) {
            showAlert(alertHost, error.message || 'Gagal login.', 'danger');
        } finally {
            setButtonLoading(loginButton, false);
        }
    });

    applyRoleMode('MAHASISWA');
    handleQueryReason();
    checkExistingSession();
})();
