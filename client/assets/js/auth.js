(() => {
    const { CLIENT_BASE } = window.SiTAApi;
    const { escapeHtml } = window.SiTAUi;

    const sidebarIcons = {
        dashboard: `
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" focusable="false">
                <path d="M1 2.5A1.5 1.5 0 0 1 2.5 1h3A1.5 1.5 0 0 1 7 2.5v3A1.5 1.5 0 0 1 5.5 7h-3A1.5 1.5 0 0 1 1 5.5zm8 0A1.5 1.5 0 0 1 10.5 1h3A1.5 1.5 0 0 1 15 2.5v3A1.5 1.5 0 0 1 13.5 7h-3A1.5 1.5 0 0 1 9 5.5zm-8 8A1.5 1.5 0 0 1 2.5 9h3A1.5 1.5 0 0 1 7 10.5v3A1.5 1.5 0 0 1 5.5 15h-3A1.5 1.5 0 0 1 1 13.5zm8 0A1.5 1.5 0 0 1 10.5 9h3a1.5 1.5 0 0 1 1.5 1.5v3a1.5 1.5 0 0 1-1.5 1.5h-3A1.5 1.5 0 0 1 9 13.5z"/>
            </svg>`,
        lecturers: `
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" focusable="false">
                <path d="M7 14s-1 0-1-1 1-4 5-4 5 3 5 4-1 1-1 1zm4-6a3 3 0 1 0 0-6 3 3 0 0 0 0 6m-5.784 6A2.24 2.24 0 0 1 5 13c0-1.355.68-2.75 1.936-3.72A6.3 6.3 0 0 0 5 9c-4 0-5 3-5 4s1 1 1 1zM4.5 8a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5"/>
            </svg>`,
        submit: `
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" focusable="false">
                <path d="M12.146.146a.5.5 0 0 1 .708 0l3 3a.5.5 0 0 1 0 .708l-10 10a.5.5 0 0 1-.168.11l-5 2a.5.5 0 0 1-.65-.65l2-5a.5.5 0 0 1 .11-.168zM11.207 2.5 13.5 4.793 14.793 3.5 12.5 1.207zm1.586 3L10.5 3.207 4 9.707V10h.5a.5.5 0 0 1 .5.5v.5h.5a.5.5 0 0 1 .5.5v.5h.293zm-9.761 5.175-.106.106-1.528 3.821 3.821-1.528.106-.106A.5.5 0 0 1 5 12.5V12h-.5a.5.5 0 0 1-.5-.5V11h-.5a.5.5 0 0 1-.468-.325"/>
            </svg>`,
        submissions: `
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" focusable="false">
                <path d="M8 3.5a.5.5 0 0 0-1 0V9a.5.5 0 0 0 .252.434l3.5 2a.5.5 0 0 0 .496-.868L8 8.71z"/>
                <path d="M8 16A8 8 0 1 0 8 0a8 8 0 0 0 0 16m7-8A7 7 0 1 1 1 8a7 7 0 0 1 14 0"/>
            </svg>`,
        students: `
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" focusable="false">
                <path d="M8.211 2.047a.5.5 0 0 0-.422 0l-7.5 3.5a.5.5 0 0 0 .025.917l7.5 3a.5.5 0 0 0 .372 0L14 7.14V13a1 1 0 0 0-1 1v2h3v-2a1 1 0 0 0-1-1V6.739l.686-.275a.5.5 0 0 0 .025-.917zM8 8.46 1.758 5.965 8 3.052l6.242 2.913z"/>
                <path d="M4.176 9.032a.5.5 0 0 0-.656.327l-.5 1.7a.5.5 0 0 0 .294.605l4.5 1.8a.5.5 0 0 0 .372 0l4.5-1.8a.5.5 0 0 0 .294-.605l-.5-1.7a.5.5 0 0 0-.656-.327L8 10.466zm-.068 1.873.22-.748 3.496 1.311a.5.5 0 0 0 .352 0l3.496-1.311.22.748L8 12.46z"/>
            </svg>`,
        guide: `
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" focusable="false">
                <path d="M1 2.828c.885-.37 2.154-.769 3.388-.893 1.33-.134 2.458.063 3.112.752v9.746c-.935-.53-2.12-.603-3.213-.493-1.18.12-2.37.461-3.287.811zm7.5-.141c.654-.689 1.782-.886 3.112-.752 1.234.124 2.503.523 3.388.893v9.923c-.918-.35-2.107-.692-3.287-.81-1.094-.111-2.278-.039-3.213.492zM8 1.783C7.015.936 5.587.81 4.287.94c-1.514.153-3.042.672-3.994 1.105A.5.5 0 0 0 0 2.5v11a.5.5 0 0 0 .707.455c.882-.4 2.303-.881 3.68-1.02 1.409-.142 2.59.087 3.223.877a.5.5 0 0 0 .78 0c.633-.79 1.814-1.019 3.222-.877 1.378.139 2.8.62 3.681 1.02A.5.5 0 0 0 16 13.5v-11a.5.5 0 0 0-.293-.455c-.952-.433-2.48-.952-3.994-1.105C10.413.809 8.985.936 8 1.783"/>
            </svg>`,
    };

    const logoutIcon = `
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" focusable="false">
            <path d="M10 12.5a.5.5 0 0 1-.5.5h-8a.5.5 0 0 1-.5-.5v-9a.5.5 0 0 1 .5-.5h8a.5.5 0 0 1 .5.5v2a.5.5 0 0 0 1 0v-2A1.5 1.5 0 0 0 9.5 2h-8A1.5 1.5 0 0 0 0 3.5v9A1.5 1.5 0 0 0 1.5 14h8a1.5 1.5 0 0 0 1.5-1.5v-2a.5.5 0 0 0-1 0z"/>
            <path d="M15.854 8.354a.5.5 0 0 0 0-.708l-3-3a.5.5 0 0 0-.708.708L14.293 7.5H5.5a.5.5 0 0 0 0 1h8.793l-2.147 2.146a.5.5 0 0 0 .708.708z"/>
        </svg>`;

    const profileIcon = `
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" focusable="false">
            <path d="M8 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6m2-3a2 2 0 1 1-4 0 2 2 0 0 1 4 0m4 8c0 1-1 1-1 1H3s-1 0-1-1 1-4 6-4 6 3 6 4m-1-.004c-.001-.246-.154-.986-.832-1.664C11.516 10.68 10.289 10 8 10s-3.516.68-4.168 1.332c-.678.678-.83 1.418-.832 1.664z"/>
        </svg>`;

    const menuIcon = `
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" focusable="false">
            <path d="M2.5 12a.5.5 0 0 1 .5-.5h10a.5.5 0 0 1 0 1H3a.5.5 0 0 1-.5-.5m0-4a.5.5 0 0 1 .5-.5h10a.5.5 0 0 1 0 1H3a.5.5 0 0 1-.5-.5m0-4a.5.5 0 0 1 .5-.5h10a.5.5 0 0 1 0 1H3a.5.5 0 0 1-.5-.5"/>
        </svg>`;

    async function requireRoleSession(expectedRole) {
        let response;
        try {
            response = await window.SiTAApi.get('/auth/me', { skipAuthRedirect: true });
        } catch (error) {
            if (error.status === 401) {
                window.location.href = `${CLIENT_BASE}/index.html`;
                return null;
            }
            throw error;
        }

        const user = response.data;
        if (!user || user.role !== expectedRole) {
            window.location.href = `${CLIENT_BASE}/index.html?reason=forbidden`;
            return null;
        }

        renderNavbarUser(user);
        bindLogout();

        return user;
    }

    function requireMahasiswaSession() {
        return requireRoleSession('MAHASISWA');
    }

    function requireKaprodiSession() {
        return requireRoleSession('KAPRODI');
    }

    function getInitials(value) {
        const words = String(value || '').trim().split(/\s+/).filter(Boolean);
        if (words.length === 0) {
            return '?';
        }
        return words.slice(0, 2).map((word) => word.charAt(0).toUpperCase()).join('');
    }

    const MAX_PHOTO_BYTES = 2 * 1024 * 1024;
    const ALLOWED_PHOTO_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
    let currentKaprodiUser = null;
    let pendingKaprodiFile = null;
    let pendingKaprodiPreviewUrl = '';

    function applyAvatar(avatarEl, name, photo, singleInitial = false) {
        if (!avatarEl) {
            return;
        }

        const filename = typeof photo === 'string' ? photo.trim() : '';

        if (filename !== '') {
            avatarEl.textContent = '';
            avatarEl.classList.add('sita-has-photo');
            avatarEl.style.backgroundImage = `url("${CLIENT_BASE}/assets/uploads/profiles/${encodeURIComponent(filename)}")`;
            return;
        }

        const trimmedName = String(name || '').trim();
        avatarEl.textContent = singleInitial
            ? (trimmedName ? trimmedName.charAt(0).toUpperCase() : '?')
            : getInitials(name);
        avatarEl.classList.remove('sita-has-photo');
        avatarEl.style.backgroundImage = '';
    }

    function revokePendingPreviewUrl() {
        if (pendingKaprodiPreviewUrl) {
            URL.revokeObjectURL(pendingKaprodiPreviewUrl);
            pendingKaprodiPreviewUrl = '';
        }
    }

    function updateKaprodiModalPreview(previewUrl) {
        const previewEl = document.getElementById('kaprodiPhotoPreview');
        if (!previewEl) {
            return;
        }

        const displayName = (currentKaprodiUser && currentKaprodiUser.full_name) || 'Oberyn Martell';

        if (previewUrl) {
            previewEl.textContent = '';
            previewEl.classList.add('sita-has-photo');
            previewEl.style.backgroundImage = `url("${previewUrl}")`;
            return;
        }

        applyAvatar(previewEl, displayName, currentKaprodiUser ? currentKaprodiUser.photo : null, true);
    }

    function syncKaprodiModalState() {
        const saveBtn = document.getElementById('kaprodiSavePhotoBtn');
        const deleteBtn = document.getElementById('kaprodiDeletePhotoBtn');
        const hasSavedPhoto = Boolean(currentKaprodiUser && currentKaprodiUser.photo);

        if (saveBtn) {
            saveBtn.disabled = !pendingKaprodiFile;
        }
        if (deleteBtn) {
            deleteBtn.classList.toggle('d-none', !hasSavedPhoto);
            deleteBtn.disabled = !hasSavedPhoto;
        }
    }

    function showKaprodiPhotoAlert(type, message) {
        const alertEl = document.getElementById('kaprodiPhotoAlert');
        if (!alertEl) {
            return;
        }
        if (!message) {
            alertEl.innerHTML = '';
            return;
        }
        const cls = type === 'success' ? 'alert-success' : 'alert-danger';
        alertEl.innerHTML = `<div class="alert ${cls} py-2 px-3 small mb-3" role="alert">${escapeHtml(message)}</div>`;
    }

    function ensureKaprodiPhotoModal() {
        let modalEl = document.getElementById('kaprodiPhotoModal');
        if (modalEl) {
            return modalEl;
        }

        const wrapper = document.createElement('div');
        wrapper.innerHTML = `
            <div class="modal fade" id="kaprodiPhotoModal" tabindex="-1" aria-labelledby="kaprodiPhotoModalLabel" aria-hidden="true">
                <div class="modal-dialog modal-dialog-centered">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h5 class="modal-title" id="kaprodiPhotoModalLabel">Foto Profil Kaprodi</h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Tutup"></button>
                        </div>
                        <div class="modal-body">
                            <div id="kaprodiPhotoAlert"></div>
                            <div class="d-flex flex-column align-items-center text-center mb-3">
                                <span
                                    id="kaprodiPhotoPreview"
                                    class="sita-sidebar-avatar mb-2"
                                    style="width: 96px; height: 96px; font-size: 2rem;"
                                    aria-hidden="true"
                                >O</span>
                                <div class="fw-semibold" id="kaprodiPhotoDisplayName">Oberyn Martell</div>
                                <div class="text-secondary small">Kepala Program Studi</div>
                            </div>
                            <div class="mb-2">
                                <label for="kaprodiPhotoInput" class="form-label small fw-medium">Pilih Foto Baru (JPG, PNG, WEBP, maks. 2 MB)</label>
                                <input
                                    type="file"
                                    class="form-control form-control-sm"
                                    id="kaprodiPhotoInput"
                                    accept="image/jpeg,image/png,image/webp"
                                >
                            </div>
                            <div class="form-text">Preview foto akan langsung ditampilkan sebelum disimpan.</div>
                        </div>
                        <div class="modal-footer justify-content-between">
                            <button type="button" id="kaprodiDeletePhotoBtn" class="btn btn-outline-danger btn-sm d-none">
                                Hapus Foto
                            </button>
                            <div class="d-flex gap-2 ms-auto">
                                <button type="button" class="btn btn-outline-secondary btn-sm" data-bs-dismiss="modal">Tutup</button>
                                <button type="button" id="kaprodiSavePhotoBtn" class="btn btn-primary btn-sm" disabled>Simpan Foto</button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
        modalEl = wrapper.firstElementChild;
        document.body.appendChild(modalEl);

        const inputEl = document.getElementById('kaprodiPhotoInput');
        const saveBtn = document.getElementById('kaprodiSavePhotoBtn');
        const deleteBtn = document.getElementById('kaprodiDeletePhotoBtn');

        inputEl.addEventListener('change', () => {
            showKaprodiPhotoAlert('', '');
            const file = inputEl.files && inputEl.files[0] ? inputEl.files[0] : null;
            revokePendingPreviewUrl();
            pendingKaprodiFile = null;

            if (!file) {
                updateKaprodiModalPreview('');
                syncKaprodiModalState();
                return;
            }

            if (!ALLOWED_PHOTO_TYPES.has(file.type)) {
                inputEl.value = '';
                showKaprodiPhotoAlert('error', 'Format foto harus JPG, PNG, atau WEBP.');
                updateKaprodiModalPreview('');
                syncKaprodiModalState();
                return;
            }

            if (file.size > MAX_PHOTO_BYTES) {
                inputEl.value = '';
                showKaprodiPhotoAlert('error', 'Ukuran foto maksimal 2 MB.');
                updateKaprodiModalPreview('');
                syncKaprodiModalState();
                return;
            }

            pendingKaprodiFile = file;
            pendingKaprodiPreviewUrl = URL.createObjectURL(file);
            updateKaprodiModalPreview(pendingKaprodiPreviewUrl);
            syncKaprodiModalState();
        });

        saveBtn.addEventListener('click', async () => {
            if (!pendingKaprodiFile) {
                return;
            }

            saveBtn.disabled = true;
            saveBtn.textContent = 'Menyimpan...';
            showKaprodiPhotoAlert('', '');

            try {
                const formData = new FormData();
                formData.append('photo', pendingKaprodiFile);
                const response = await window.SiTAApi.post('/kaprodi/profile/photo', formData);
                const updated = response.data || {};
                currentKaprodiUser = {
                    ...(currentKaprodiUser || {}),
                    photo: updated.photo || null,
                    full_name: updated.full_name || 'Oberyn Martell',
                };
                revokePendingPreviewUrl();
                pendingKaprodiFile = null;
                inputEl.value = '';
                renderNavbarUser(currentKaprodiUser);
                updateKaprodiModalPreview('');
                syncKaprodiModalState();
                showKaprodiPhotoAlert('success', 'Foto profil Kaprodi berhasil disimpan.');
            } catch (error) {
                showKaprodiPhotoAlert('error', error.message || 'Gagal menyimpan foto profil.');
            } finally {
                saveBtn.textContent = 'Simpan Foto';
                syncKaprodiModalState();
            }
        });

        deleteBtn.addEventListener('click', async () => {
            deleteBtn.disabled = true;
            deleteBtn.textContent = 'Menghapus...';
            showKaprodiPhotoAlert('', '');

            try {
                await window.SiTAApi.del('/kaprodi/profile/photo');
                currentKaprodiUser = {
                    ...(currentKaprodiUser || {}),
                    photo: null,
                };
                revokePendingPreviewUrl();
                pendingKaprodiFile = null;
                inputEl.value = '';
                renderNavbarUser(currentKaprodiUser);
                updateKaprodiModalPreview('');
                syncKaprodiModalState();
                showKaprodiPhotoAlert('success', 'Foto profil dihapus. Avatar kembali menggunakan inisial O.');
            } catch (error) {
                showKaprodiPhotoAlert('error', error.message || 'Gagal menghapus foto profil.');
            } finally {
                deleteBtn.textContent = 'Hapus Foto';
                syncKaprodiModalState();
            }
        });

        modalEl.addEventListener('hidden.bs.modal', () => {
            revokePendingPreviewUrl();
            pendingKaprodiFile = null;
            inputEl.value = '';
            showKaprodiPhotoAlert('', '');
            updateKaprodiModalPreview('');
            syncKaprodiModalState();
        });

        return modalEl;
    }

    function bindKaprodiPhotoTrigger() {
        const btn = document.getElementById('kaprodiPhotoBtn');
        if (!btn || btn.dataset.bound === '1') {
            return;
        }
        btn.dataset.bound = '1';

        btn.addEventListener('click', () => {
            const modalEl = ensureKaprodiPhotoModal();
            const displayNameEl = document.getElementById('kaprodiPhotoDisplayName');
            if (displayNameEl) {
                displayNameEl.textContent = (currentKaprodiUser && currentKaprodiUser.full_name) || 'Oberyn Martell';
            }
            updateKaprodiModalPreview('');
            syncKaprodiModalState();
            if (window.bootstrap && window.bootstrap.Modal) {
                window.bootstrap.Modal.getOrCreateInstance(modalEl).show();
            }
        });
    }

    function renderNavbarUser(user) {
        const userNameEl = document.getElementById('navUserName') || document.getElementById('navStudentName');
        const userSubEl = document.getElementById('navUserSub') || document.getElementById('navStudentNim');
        const avatarEl = document.getElementById('navUserAvatar');

        if (user.role === 'MAHASISWA') {
            const student = user.student || {};
            const displayName = student.name || user.username;
            if (userNameEl) {
                userNameEl.textContent = displayName;
            }
            if (userSubEl) {
                userSubEl.textContent = student.nim ? `NIM ${student.nim}` : '';
            }
            applyAvatar(avatarEl, displayName, student.photo);
            return;
        }

        const displayName = (typeof user.full_name === 'string' && user.full_name.trim() !== '')
            ? user.full_name.trim()
            : 'Oberyn Martell';
        currentKaprodiUser = { ...user, role: 'KAPRODI', full_name: displayName };

        if (userNameEl) {
            userNameEl.textContent = displayName;
        }
        if (userSubEl) {
            userSubEl.textContent = 'Kepala Program Studi';
        }
        applyAvatar(avatarEl, displayName, currentKaprodiUser.photo || null, true);
        bindKaprodiPhotoTrigger();
    }

    function bindLogout() {
        const logoutBtn = document.getElementById('logoutButton');
        if (!logoutBtn || logoutBtn.dataset.bound === '1') {
            return;
        }
        logoutBtn.dataset.bound = '1';

        logoutBtn.addEventListener('click', async () => {
            logoutBtn.disabled = true;
            try {
                await window.SiTAApi.post('/auth/logout', {}, { skipAuthRedirect: true });
            } catch (_ignore) {
                // Tetap arahkan ke halaman login meskipun sesi sudah habis.
            }
            window.location.href = `${CLIENT_BASE}/index.html?reason=logout`;
        });
    }

    function buildSidebarHtml(roleLabel, homeHref, pages, activePage, profileHref, isKaprodi = false) {
        const navLinks = pages.map((page) => {
            const isActive = page.key === activePage;
            const activeClass = isActive ? ' active' : '';
            const currentAttr = isActive ? ' aria-current="page"' : '';
            return `
                <li class="nav-item">
                    <a class="sita-sidebar-link${activeClass}" href="${escapeHtml(page.href)}"${currentAttr}>
                        <span class="sita-sidebar-link-icon">${page.icon || ''}</span>
                        <span class="sita-sidebar-link-label">${escapeHtml(page.label)}</span>
                    </a>
                </li>`;
        }).join('');

        return `
            <header class="sita-mobile-topbar d-lg-none">
                <button
                    class="sita-sidebar-toggle"
                    type="button"
                    data-bs-toggle="offcanvas"
                    data-bs-target="#sitaSidebar"
                    aria-controls="sitaSidebar"
                    aria-label="Buka menu navigasi"
                >
                    ${menuIcon}
                </button>
                <a class="sita-mobile-brand" href="${escapeHtml(homeHref)}" aria-label="SiTA - Sistem Tugas Akhir">
                    <img src="${escapeHtml(CLIENT_BASE)}/assets/images/logo-sita.png" alt="Logo SiTA" class="sita-mobile-logo">
                </a>
                <span class="badge sita-role-badge">${escapeHtml(roleLabel)}</span>
            </header>

            <aside class="offcanvas-lg offcanvas-start sita-sidebar" tabindex="-1" id="sitaSidebar" aria-label="Navigasi utama SiTA">
                <div class="offcanvas-header sita-sidebar-header d-lg-none">
                    <h2 class="offcanvas-title h6 mb-0">Menu SiTA</h2>
                    <button type="button" class="btn-close btn-close-white" data-bs-dismiss="offcanvas" data-bs-target="#sitaSidebar" aria-label="Tutup menu"></button>
                </div>
                <div class="sita-sidebar-body">
                    <a class="sita-sidebar-brand" href="${escapeHtml(homeHref)}" aria-label="SiTA - Sistem Tugas Akhir">
                        <img src="${escapeHtml(CLIENT_BASE)}/assets/images/logo-sita.png" alt="Logo SiTA" class="sita-sidebar-logo">
                    </a>

                    <span class="sita-sidebar-role">${escapeHtml(roleLabel)}</span>

                    <nav class="sita-sidebar-nav" aria-label="Menu utama">
                        <span class="sita-sidebar-nav-label">Menu Utama</span>
                        <ul class="nav flex-column gap-1">
                            ${navLinks}
                        </ul>
                    </nav>

                    <div class="sita-sidebar-account">
                        <div class="sita-sidebar-account-heading">Akun</div>
                        <div class="sita-sidebar-user">
                            <span id="navUserAvatar" class="sita-sidebar-avatar" aria-hidden="true">?</span>
                            <div class="sita-sidebar-user-text">
                                <div id="navUserName" class="sita-sidebar-user-name">Memuat...</div>
                                <div id="navUserSub" class="sita-sidebar-user-sub"></div>
                            </div>
                        </div>
                        ${profileHref ? `
                        <a class="sita-sidebar-profile${activePage === 'profile' ? ' active' : ''}" href="${escapeHtml(profileHref)}"${activePage === 'profile' ? ' aria-current="page"' : ''}>
                            ${profileIcon}
                            <span>Profil Saya</span>
                        </a>` : (isKaprodi ? `
                        <button id="kaprodiPhotoBtn" type="button" class="sita-sidebar-profile">
                            ${profileIcon}
                            <span>Foto Profil</span>
                        </button>` : '')}
                        <button id="logoutButton" type="button" class="btn sita-sidebar-logout w-100">
                            ${logoutIcon}
                            <span>Logout</span>
                        </button>
                    </div>
                </div>
            </aside>
        `;
    }

    function mountSidebar(roleLabel, homeHref, pages, activePage, profileHref = null, isKaprodi = false) {
        const host = document.getElementById('navbarHost');
        if (!host) {
            return;
        }
        host.innerHTML = buildSidebarHtml(roleLabel, homeHref, pages, activePage, profileHref, isKaprodi);
        document.body.classList.add('sita-has-sidebar');
    }

    function mountNavbar(activePage) {
        const pages = [
            { key: 'dashboard', label: 'Dashboard', href: `${CLIENT_BASE}/mahasiswa/index.html`, icon: sidebarIcons.dashboard },
            { key: 'lecturers', label: 'Daftar Dosen', href: `${CLIENT_BASE}/mahasiswa/lecturers.html`, icon: sidebarIcons.lecturers },
            { key: 'submit', label: 'Ajukan Judul', href: `${CLIENT_BASE}/mahasiswa/submit.html`, icon: sidebarIcons.submit },
            { key: 'submissions', label: 'Status Pengajuan', href: `${CLIENT_BASE}/mahasiswa/submissions.html`, icon: sidebarIcons.submissions },
            { key: 'guide', label: 'Panduan Pengguna', href: `${CLIENT_BASE}/mahasiswa/guide.html`, icon: sidebarIcons.guide },
        ];
        mountSidebar(
            'Mahasiswa',
            `${CLIENT_BASE}/mahasiswa/index.html`,
            pages,
            activePage,
            `${CLIENT_BASE}/mahasiswa/profile.html`
        );
    }

    function mountKaprodiNavbar(activePage) {
        const pages = [
            { key: 'dashboard', label: 'Dashboard', href: `${CLIENT_BASE}/kaprodi/index.html`, icon: sidebarIcons.dashboard },
            { key: 'submissions', label: 'Pengajuan', href: `${CLIENT_BASE}/kaprodi/submissions.html`, icon: sidebarIcons.submissions },
            { key: 'lecturers', label: 'Dosen & Kuota', href: `${CLIENT_BASE}/kaprodi/lecturers.html`, icon: sidebarIcons.lecturers },
            { key: 'students', label: 'Mahasiswa', href: `${CLIENT_BASE}/kaprodi/students.html`, icon: sidebarIcons.students },
        ];
        mountSidebar('Kaprodi', `${CLIENT_BASE}/kaprodi/index.html`, pages, activePage, null, true);
        bindKaprodiPhotoTrigger();
    }

    window.SiTAAuth = {
        requireMahasiswaSession,
        requireKaprodiSession,
        mountNavbar,
        mountKaprodiNavbar,
        getInitials,
        renderNavbarUser,
    };
})();
