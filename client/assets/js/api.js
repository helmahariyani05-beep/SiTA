(() => {
    const marker = '/client';
    const pathIndex = window.location.pathname.indexOf(marker);
    const projectBase = pathIndex !== -1 ? window.location.pathname.slice(0, pathIndex) : '';

    const API_BASE = `${projectBase}/api`;
    const CLIENT_BASE = `${projectBase}/client`;

    const CONFLICT_MESSAGES = {
        QUOTA_FULL: 'Kuota bimbingan dosen yang dipilih sudah penuh pada periode aktif.',
        QUOTA_BELOW_APPROVED: 'Kuota baru tidak boleh lebih kecil dari jumlah pengajuan yang sudah disetujui.',
        SUBMISSION_ALREADY_PROCESSED: 'Pengajuan ini sudah diproses sebelumnya.',
        ACTIVE_SUBMISSION_EXISTS: 'Mahasiswa sudah memiliki pengajuan aktif pada periode ini.',
        LECTURER_INACTIVE: 'Dosen pembimbing yang dipilih sedang tidak aktif.',
        NO_ACTIVE_PERIOD: 'Saat ini tidak ada periode tugas akhir yang aktif. Hubungi administrator database.',
        PERIOD_NOT_ACTIVE: 'Periode pengajuan sudah tidak aktif.',
        USERNAME_TAKEN: 'Username sudah digunakan oleh akun lain.',
        NIM_TAKEN: 'NIM sudah digunakan oleh mahasiswa lain.',
        NIDN_TAKEN: 'NIDN sudah digunakan oleh dosen lain.',
        TRANSACTION_CONFLICT: 'Terjadi konflik transaksi di server. Silakan coba kembali.',
        VALIDATION_ERROR: 'Data yang dikirim tidak valid. Periksa kembali isian Anda.',
        INVALID_CREDENTIALS: 'Username atau password salah.',
        UNAUTHENTICATED: 'Sesi Anda telah berakhir. Silakan login kembali.',
        FORBIDDEN: 'Anda tidak memiliki hak akses untuk fitur ini.',
        NOT_FOUND: 'Data yang diminta tidak ditemukan.',
    };

    class ApiError extends Error {
        constructor(status, code, message, data = null) {
            super(message);
            this.name = 'ApiError';
            this.status = status;
            this.code = code;
            this.data = data;
        }
    }

    function resolveFriendlyMessage(status, code, serverMessage) {
        if (serverMessage && typeof serverMessage === 'string' && serverMessage.trim() !== '') {
            if (status === 409 && code && CONFLICT_MESSAGES[code]) {
                return `${serverMessage} (${CONFLICT_MESSAGES[code]})`;
            }
            return serverMessage;
        }

        if (code && CONFLICT_MESSAGES[code]) {
            return CONFLICT_MESSAGES[code];
        }

        if (status >= 500) {
            return 'Terjadi kesalahan pada server. Silakan coba beberapa saat lagi.';
        }

        return 'Permintaan gagal diproses.';
    }

    async function request(endpoint, options = {}) {
        const normalizedEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
        const url = `${API_BASE}${normalizedEndpoint}`;

        const headers = {
            Accept: 'application/json',
            ...(options.headers || {}),
        };

        const fetchOptions = {
            method: options.method || 'GET',
            credentials: 'same-origin',
            headers,
        };

        if (options.body !== undefined) {
            if (options.body instanceof FormData) {
                fetchOptions.body = options.body;
            } else {
                headers['Content-Type'] = 'application/json';
                fetchOptions.body = JSON.stringify(options.body);
            }
        }

        const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
        const timeoutId = controller ? window.setTimeout(() => controller.abort(), 15000) : null;
        if (controller) {
            fetchOptions.signal = controller.signal;
        }

        let response;
        try {
            response = await fetch(url, fetchOptions);
        } catch (networkError) {
            if (networkError && networkError.name === 'AbortError') {
                throw new ApiError(0, 'TIMEOUT_ERROR', 'Koneksi ke server melebihi batas waktu. Periksa layanan Apache/MySQL di XAMPP.');
            }
            throw new ApiError(0, 'NETWORK_ERROR', 'Tidak dapat terhubung ke server API. Periksa koneksi atau layanan XAMPP.');
        } finally {
            if (timeoutId !== null) {
                window.clearTimeout(timeoutId);
            }
        }

        let payload = null;
        try {
            payload = await response.json();
        } catch (_parseError) {
            payload = null;
        }

        if (!response.ok || !payload || payload.success !== true) {
            const code = payload && typeof payload.code === 'string' ? payload.code : 'UNKNOWN_ERROR';
            const message = resolveFriendlyMessage(
                response.status,
                code,
                payload && typeof payload.message === 'string' ? payload.message : ''
            );

            if (response.status === 401 && !options.skipAuthRedirect) {
                window.location.href = `${CLIENT_BASE}/index.html?reason=expired`;
            }

            throw new ApiError(response.status, code, message, payload ? payload.data : null);
        }

        return payload;
    }

    window.SiTAApi = {
        API_BASE,
        CLIENT_BASE,
        ApiError,
        get: (endpoint, options = {}) => request(endpoint, { ...options, method: 'GET' }),
        post: (endpoint, body, options = {}) => request(endpoint, { ...options, method: 'POST', body }),
        put: (endpoint, body, options = {}) => request(endpoint, { ...options, method: 'PUT', body }),
        del: (endpoint, body, options = {}) => request(endpoint, { ...options, method: 'DELETE', body }),
        upload: (endpoint, formData, options = {}) => request(endpoint, { ...options, method: 'POST', body: formData }),
    };
})();
