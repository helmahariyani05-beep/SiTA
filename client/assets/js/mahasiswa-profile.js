(() => {
    const { showAlert } = window.SiTAUi;
    const { CLIENT_BASE } = window.SiTAApi;
    const { getInitials } = window.SiTAAuth;

    window.SiTAAuth.mountNavbar('profile');

    const alertHost = document.getElementById('profileAlert');
    const avatarEl = document.getElementById('profileAvatar');
    const nameEl = document.getElementById('profileName');
    const nimEl = document.getElementById('profileNim');
    const studyProgramEl = document.getElementById('profileStudyProgram');
    const form = document.getElementById('profileForm');
    const nameInput = document.getElementById('nameInput');
    const nimInput = document.getElementById('nimInput');
    const studyProgramInput = document.getElementById('studyProgramInput');
    const saveButton = document.getElementById('profileSaveBtn');
    const photoForm = document.getElementById('photoForm');
    const photoInput = document.getElementById('photoInput');
    const photoFileName = document.getElementById('photoFileName');
    const photoUploadButton = document.getElementById('photoUploadBtn');
    const photoDeleteButton = document.getElementById('photoDeleteBtn');

    const MAX_PHOTO_BYTES = 2 * 1024 * 1024;
    const ALLOWED_PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

    let currentUser = null;
    let currentProfile = null;
    let previewUrl = null;

    function photoUrl(photo) {
        if (!photo) {
            return '';
        }
        return `${CLIENT_BASE}/assets/uploads/profiles/${encodeURIComponent(photo)}`;
    }

    function renderAvatar(profile) {
        const url = photoUrl(profile.photo);

        if (url !== '') {
            avatarEl.textContent = '';
            avatarEl.classList.add('sita-has-photo');
            avatarEl.style.backgroundImage = `url("${url}")`;
        } else {
            avatarEl.textContent = getInitials(profile.name);
            avatarEl.classList.remove('sita-has-photo');
            avatarEl.style.backgroundImage = '';
        }
    }

    function syncNavbar(profile) {
        if (!currentUser) {
            return;
        }
        currentUser = {
            ...currentUser,
            student: {
                ...(currentUser.student || {}),
                name: profile.name,
                nim: profile.nim,
                study_program: profile.study_program,
                photo: profile.photo,
            },
        };
        window.SiTAAuth.renderNavbarUser(currentUser);
    }

    function renderProfile(profile) {
        currentProfile = profile;
        renderAvatar(profile);
        nameEl.textContent = profile.name;
        nimEl.textContent = `NIM ${profile.nim}`;
        studyProgramEl.textContent = profile.study_program;

        nameInput.value = profile.name;
        nimInput.value = profile.nim;
        studyProgramInput.value = profile.study_program;

        photoDeleteButton.classList.toggle('d-none', !profile.photo);
        syncNavbar(profile);
    }

    function resetPhotoSelection() {
        photoInput.value = '';
        photoFileName.textContent = 'JPG, PNG, atau WEBP. Maksimal 2 MB.';
        photoUploadButton.disabled = true;
        if (previewUrl) {
            URL.revokeObjectURL(previewUrl);
            previewUrl = null;
        }
    }

    function setBusy(button, busy, busyLabel, idleLabel) {
        button.disabled = busy;
        button.textContent = busy ? busyLabel : idleLabel;
    }

    async function loadProfile() {
        try {
            const response = await window.SiTAApi.get('/profile');
            renderProfile(response.data);
        } catch (error) {
            showAlert(alertHost, error.message || 'Gagal memuat profil.', 'danger');
        }
    }

    form.addEventListener('submit', async (event) => {
        event.preventDefault();

        const name = nameInput.value.trim();
        const studyProgram = studyProgramInput.value.trim();

        if (name === '' || studyProgram === '') {
            showAlert(alertHost, 'Nama dan program studi wajib diisi.', 'warning');
            return;
        }

        setBusy(saveButton, true, 'Menyimpan...', 'Simpan Perubahan');

        try {
            const response = await window.SiTAApi.put('/profile', {
                name,
                study_program: studyProgram,
            });
            renderProfile(response.data);
            showAlert(alertHost, response.message || 'Profil berhasil diperbarui.', 'success');
        } catch (error) {
            showAlert(alertHost, error.message || 'Profil gagal diperbarui.', 'danger');
        } finally {
            setBusy(saveButton, false, 'Menyimpan...', 'Simpan Perubahan');
        }
    });

    photoInput.addEventListener('change', () => {
        const file = photoInput.files && photoInput.files[0];

        if (!file) {
            resetPhotoSelection();
            return;
        }

        if (!ALLOWED_PHOTO_TYPES.includes(file.type)) {
            showAlert(alertHost, 'Format foto harus JPG, PNG, atau WEBP.', 'warning');
            resetPhotoSelection();
            return;
        }

        if (file.size > MAX_PHOTO_BYTES) {
            showAlert(alertHost, 'Ukuran foto maksimal 2 MB.', 'warning');
            resetPhotoSelection();
            return;
        }

        if (previewUrl) {
            URL.revokeObjectURL(previewUrl);
        }
        previewUrl = URL.createObjectURL(file);

        avatarEl.textContent = '';
        avatarEl.classList.add('sita-has-photo');
        avatarEl.style.backgroundImage = `url("${previewUrl}")`;

        photoFileName.textContent = `${file.name} (${Math.ceil(file.size / 1024)} KB)`;
        photoUploadButton.disabled = false;
    });

    photoForm.addEventListener('submit', async (event) => {
        event.preventDefault();

        const file = photoInput.files && photoInput.files[0];

        if (!file) {
            showAlert(alertHost, 'Pilih foto profil terlebih dahulu.', 'warning');
            return;
        }

        const formData = new FormData();
        formData.append('photo', file);

        setBusy(photoUploadButton, true, 'Mengunggah...', 'Unggah Foto');

        try {
            const response = await window.SiTAApi.upload('/profile/photo', formData);
            resetPhotoSelection();
            renderProfile(response.data);
            showAlert(alertHost, response.message || 'Foto profil berhasil diperbarui.', 'success');
        } catch (error) {
            resetPhotoSelection();
            if (currentProfile) {
                renderAvatar(currentProfile);
            }
            showAlert(alertHost, error.message || 'Foto profil gagal diunggah.', 'danger');
        } finally {
            photoUploadButton.textContent = 'Unggah Foto';
            photoUploadButton.disabled = !(photoInput.files && photoInput.files[0]);
        }
    });

    photoDeleteButton.addEventListener('click', async () => {
        if (!window.confirm('Hapus foto profil saat ini?')) {
            return;
        }

        setBusy(photoDeleteButton, true, 'Menghapus...', 'Hapus Foto');

        try {
            const response = await window.SiTAApi.del('/profile/photo');
            resetPhotoSelection();
            renderProfile(response.data);
            showAlert(alertHost, response.message || 'Foto profil berhasil dihapus.', 'success');
        } catch (error) {
            showAlert(alertHost, error.message || 'Foto profil gagal dihapus.', 'danger');
        } finally {
            setBusy(photoDeleteButton, false, 'Menghapus...', 'Hapus Foto');
        }
    });

    async function init() {
        currentUser = await window.SiTAAuth.requireMahasiswaSession();
        if (!currentUser) {
            return;
        }
        await loadProfile();
    }

    init();
})();
