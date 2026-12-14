(() => {
    const { CLIENT_BASE } = window.SiTAApi;
    const {
        escapeHtml,
        showAlert,
        statusBadge,
        formatDateTime,
        resolveActiveSubmission,
        resolveLatestActivePeriodRejected,
        resolveActivePeriodInfo,
        setButtonLoading,
    } = window.SiTAUi;

    window.SiTAAuth.mountNavbar('submit');

    const alertHost = document.getElementById('submitAlert');
    const periodBadgeHost = document.getElementById('periodBadgeHost');
    const resubmitNoticeHost = document.getElementById('resubmitNoticeHost');
    const blockedHost = document.getElementById('blockedHost');
    const submitCard = document.getElementById('submitCard');
    const form = document.getElementById('submissionForm');
    const lecturerSelect = document.getElementById('lecturerId');
    const lecturerHint = document.getElementById('lecturerHint');
    const titleInput = document.getElementById('title');
    const descriptionInput = document.getElementById('description');
    const titleCounter = document.getElementById('titleCounter');
    const descriptionCounter = document.getElementById('descriptionCounter');
    const submitButton = document.getElementById('submitButton');

    let lecturers = [];

    function updateCounters() {
        titleCounter.textContent = `${titleInput.value.length} / 255`;
        descriptionCounter.textContent = `${descriptionInput.value.length} / 10000`;
    }

    function updateLecturerHint() {
        const selectedId = Number(lecturerSelect.value);
        const found = lecturers.find((item) => Number(item.id) === selectedId);
        if (!found) {
            lecturerHint.innerHTML = '';
            return;
        }
        const remaining = Number(found.remaining_quota) || 0;
        const quota = Number(found.quota) || 0;
        const approved = Number(found.approved_count) || 0;

        if (remaining <= 0) {
            lecturerHint.innerHTML = `<span class="text-danger fw-medium">Perhatian: Kuota dosen ini pada periode aktif sudah penuh (${approved}/${quota}). Persetujuan hanya dapat dilakukan jika kuota masih tersedia.</span>`;
        } else {
            lecturerHint.innerHTML = `<span class="text-secondary">Bidang: ${escapeHtml(found.expertise)} &bull; Kuota terpakai: ${approved}/${quota} &bull; Sisa kuota: <strong>${remaining}</strong></span>`;
        }
    }

    function renderBlockedState(activeSubmission) {
        submitCard.classList.add('d-none');
        resubmitNoticeHost.innerHTML = '';

        const isApproved = activeSubmission.status === 'APPROVED';
        const explanation = isApproved
            ? 'Pengajuan Anda sudah berstatus APPROVED dan menggunakan kuota dosen pembimbing. Pengajuan yang telah disetujui bersifat final dan tidak dapat diajukan ulang pada periode yang sama.'
            : 'Anda masih memiliki pengajuan berstatus PENDING pada periode aktif. Anda tidak dapat membuat pengajuan kedua selama pengajuan tersebut belum diproses oleh Kaprodi.';

        blockedHost.innerHTML = `
            <div class="sita-card p-4">
                <div class="alert ${isApproved ? 'alert-success' : 'alert-warning'} mb-3">
                    <div class="fw-bold mb-1">Form Pengajuan Dinonaktifkan</div>
                    <div>${escapeHtml(explanation)}</div>
                </div>
                <div class="border rounded-3 p-3 mb-3 bg-light">
                    <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
                        <span class="fw-semibold">${escapeHtml(activeSubmission.title)}</span>
                        ${statusBadge(activeSubmission.status)}
                    </div>
                    <div class="small text-secondary">
                        Dosen Pembimbing: ${escapeHtml(activeSubmission.lecturer.name)} (${escapeHtml(activeSubmission.lecturer.nidn)})
                        <br>
                        Periode: ${escapeHtml(activeSubmission.period.name)} (${escapeHtml(activeSubmission.period.code)})
                        <br>
                        Diajukan pada: ${escapeHtml(formatDateTime(activeSubmission.submitted_at))}
                    </div>
                </div>
                <a href="submissions.html" class="btn btn-primary">Lihat Status &amp; Riwayat Pengajuan</a>
            </div>
        `;
    }

    function populateLecturers() {
        const preselectedId = new URLSearchParams(window.location.search).get('lecturer_id');
        const options = ['<option value="">-- Pilih Dosen Pembimbing --</option>'];

        lecturers.forEach((lecturer) => {
            const remaining = Number(lecturer.remaining_quota) || 0;
            const quotaText = remaining > 0 ? `Sisa kuota: ${remaining}/${lecturer.quota}` : 'Kuota Penuh';
            const selected = preselectedId && String(lecturer.id) === String(preselectedId) ? ' selected' : '';
            options.push(
                `<option value="${escapeHtml(lecturer.id)}"${selected}>${escapeHtml(lecturer.name)} — ${escapeHtml(lecturer.expertise)} (${escapeHtml(quotaText)})</option>`
            );
        });

        lecturerSelect.innerHTML = options.join('');
        updateLecturerHint();
    }

    async function loadPageState() {
        showAlert(alertHost, '');
        blockedHost.innerHTML = '';
        resubmitNoticeHost.innerHTML = '';

        const [submissionsResult, lecturersResult] = await Promise.allSettled([
            window.SiTAApi.get('/submissions/my'),
            window.SiTAApi.get('/lecturers'),
        ]);

        let submissions = [];
        if (submissionsResult.status === 'fulfilled') {
            submissions = submissionsResult.value.data || [];
        } else {
            showAlert(alertHost, submissionsResult.reason.message || 'Gagal memuat status pengajuan.', 'danger');
            return;
        }

        const activeSubmission = resolveActiveSubmission(submissions);
        const latestRejected = resolveLatestActivePeriodRejected(submissions);
        let activePeriodInfo = resolveActivePeriodInfo(submissions);

        let hasActivePeriod = true;
        if (lecturersResult.status === 'fulfilled') {
            const payload = lecturersResult.value.data || {};
            lecturers = Array.isArray(payload.lecturers) ? payload.lecturers : [];
            activePeriodInfo = payload.period || activePeriodInfo;
            periodBadgeHost.innerHTML = activePeriodInfo
                ? `<span class="badge text-bg-primary fs-6">Periode Aktif: ${escapeHtml(activePeriodInfo.name)} (${escapeHtml(activePeriodInfo.code)})</span>`
                : '<span class="badge text-bg-primary fs-6">Periode Aktif Tersedia</span>';
        } else if (lecturersResult.reason && lecturersResult.reason.code === 'NO_ACTIVE_PERIOD') {
            hasActivePeriod = false;
            periodBadgeHost.innerHTML = '<span class="badge text-bg-danger fs-6">Tidak Ada Periode Aktif</span>';
            showAlert(alertHost, lecturersResult.reason.message, 'warning');
        } else {
            showAlert(alertHost, lecturersResult.reason.message || 'Gagal memuat daftar dosen.', 'danger');
            return;
        }

        if (activeSubmission) {
            renderBlockedState(activeSubmission);
            return;
        }

        if (!hasActivePeriod) {
            submitCard.classList.add('d-none');
            return;
        }

        if (latestRejected) {
            resubmitNoticeHost.innerHTML = `
                <div class="alert alert-info mb-3">
                    <div class="fw-semibold mb-1">Pengajuan Ulang Setelah Penolakan</div>
                    <div class="small">
                        Pengajuan Anda sebelumnya (<strong>${escapeHtml(latestRejected.title)}</strong>) ditolak dengan alasan:
                        <em>${escapeHtml(latestRejected.rejection_reason || '-')}</em>.
                        Pengajuan lama tetap tersimpan sebagai riwayat berstatus <code>REJECTED</code>.
                    </div>
                </div>
            `;
        }

        populateLecturers();
        submitCard.classList.remove('d-none');
    }

    lecturerSelect.addEventListener('change', updateLecturerHint);
    titleInput.addEventListener('input', updateCounters);
    descriptionInput.addEventListener('input', updateCounters);

    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        showAlert(alertHost, '');

        const lecturerId = Number(lecturerSelect.value);
        const title = titleInput.value.trim();
        const description = descriptionInput.value.trim();

        if (!form.checkValidity() || !Number.isInteger(lecturerId) || lecturerId <= 0 || title === '' || description === '') {
            form.classList.add('was-validated');
            return;
        }

        setButtonLoading(submitButton, true, 'Mengirim...');
        try {
            await window.SiTAApi.post('/submissions', {
                title,
                description,
                lecturer_id: lecturerId,
            });
            window.location.href = `${CLIENT_BASE}/mahasiswa/submissions.html?created=1`;
        } catch (error) {
            showAlert(alertHost, error.message || 'Gagal mengirim pengajuan.', 'danger');
            if (error.status === 409 && (error.code === 'ACTIVE_SUBMISSION_EXISTS' || error.code === 'LECTURER_INACTIVE' || error.code === 'NO_ACTIVE_PERIOD')) {
                await loadPageState();
            }
        } finally {
            setButtonLoading(submitButton, false);
        }
    });

    async function init() {
        const user = await window.SiTAAuth.requireMahasiswaSession();
        if (!user) {
            return;
        }
        updateCounters();
        await loadPageState();
    }

    init();
})();
