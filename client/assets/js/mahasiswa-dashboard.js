(() => {
    const {
        escapeHtml,
        showAlert,
        statusBadge,
        statusLabel,
        formatDateTime,
        resolveActiveSubmission,
        resolveLatestActivePeriodRejected,
        resolveActivePeriodInfo,
    } = window.SiTAUi;

    window.SiTAAuth.mountNavbar('dashboard');

    const alertHost = document.getElementById('dashboardAlert');
    const studentIdentityEl = document.getElementById('studentIdentity');
    const periodBadgeHost = document.getElementById('periodBadgeHost');
    const statActiveStatusEl = document.getElementById('statActiveStatus');
    const statActiveSubtextEl = document.getElementById('statActiveSubtext');
    const statLecturersEl = document.getElementById('statLecturers');
    const statLecturerSubtextEl = document.getElementById('statLecturerSubtext');
    const statTotalSubmissionsEl = document.getElementById('statTotalSubmissions');
    const activeSubmissionCardEl = document.getElementById('activeSubmissionCard');
    const lecturerPreviewListEl = document.getElementById('lecturerPreviewList');

    function renderPeriodBadge(hasActivePeriod, periodInfo) {
        if (!hasActivePeriod) {
            periodBadgeHost.innerHTML = `
                <div class="sita-period-pill sita-period-pill-inactive">
                    <span class="sita-period-dot" aria-hidden="true"></span>
                    <div>
                        <div class="sita-period-label">Status Periode</div>
                        <div class="sita-period-name">Tidak Ada Periode Aktif</div>
                    </div>
                </div>
            `;
            return;
        }
        if (periodInfo) {
            periodBadgeHost.innerHTML = `
                <div class="sita-period-pill">
                    <span class="sita-period-dot" aria-hidden="true"></span>
                    <div>
                        <div class="sita-period-label">Periode Aktif</div>
                        <div class="sita-period-name">
                            ${escapeHtml(periodInfo.name)}
                            <span class="sita-period-code">${escapeHtml(periodInfo.code)}</span>
                        </div>
                    </div>
                </div>
            `;
            return;
        }
        periodBadgeHost.innerHTML = `
            <div class="sita-period-pill">
                <span class="sita-period-dot" aria-hidden="true"></span>
                <div>
                    <div class="sita-period-label">Periode Aktif</div>
                    <div class="sita-period-name">Periode Aktif Tersedia</div>
                </div>
            </div>
        `;
    }

    function renderActiveSubmissionPanel(activeSubmission, latestRejected) {
        if (activeSubmission) {
            const isApproved = activeSubmission.status === 'APPROVED';
            const infoNote = isApproved
                ? 'Pengajuan Anda sudah disetujui dan menggunakan satu slot kuota dosen pembimbing. Status APPROVED bersifat final.'
                : 'Pengajuan Anda sedang menunggu keputusan Kaprodi. Anda tidak dapat membuat pengajuan baru selama masih ada pengajuan PENDING.';

            activeSubmissionCardEl.innerHTML = `
                <div class="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
                    <h3 class="h5 fw-bold mb-0">${escapeHtml(activeSubmission.title)}</h3>
                    ${statusBadge(activeSubmission.status)}
                </div>
                <div class="sita-meta-grid mb-3">
                    <div class="sita-meta-box">
                        <div class="sita-meta-label">Dosen Pembimbing</div>
                        <div class="sita-meta-value">${escapeHtml(activeSubmission.lecturer.name)}</div>
                        <div class="small text-secondary">NIDN ${escapeHtml(activeSubmission.lecturer.nidn)}</div>
                    </div>
                    <div class="sita-meta-box">
                        <div class="sita-meta-label">Periode &amp; Waktu</div>
                        <div class="sita-meta-value">${escapeHtml(activeSubmission.period.name)}</div>
                        <div class="small text-secondary">${escapeHtml(formatDateTime(activeSubmission.submitted_at))}</div>
                    </div>
                </div>
                <div class="alert ${isApproved ? 'alert-success' : 'alert-warning'} small mb-3">
                    ${escapeHtml(infoNote)}
                </div>
                <a href="submissions.html" class="btn btn-primary btn-sm px-3">Lihat Detail &amp; Riwayat</a>
            `;
            return;
        }

        if (latestRejected) {
            activeSubmissionCardEl.innerHTML = `
                <div class="alert alert-danger mb-3">
                    <div class="fw-semibold mb-1">Pengajuan sebelumnya pada periode aktif ditolak</div>
                    <div class="small mb-1">Judul: <strong>${escapeHtml(latestRejected.title)}</strong></div>
                    <div class="small">Alasan penolakan: ${escapeHtml(latestRejected.rejection_reason || '-')}</div>
                </div>
                <p class="small text-secondary mb-3">Anda diperbolehkan membuat pengajuan judul baru pada periode aktif ini.</p>
                <div class="d-flex flex-wrap gap-2">
                    <a href="submit.html" class="btn btn-primary">Ajukan Ulang Judul</a>
                    <a href="submissions.html" class="btn btn-outline-secondary">Lihat Riwayat</a>
                </div>
            `;
            return;
        }

        activeSubmissionCardEl.innerHTML = `
            <div class="sita-empty-state sita-empty-compact mb-3">
                <div class="fw-semibold text-body">Belum Ada Pengajuan Aktif</div>
                <div class="small">Anda belum memiliki pengajuan judul tugas akhir pada periode aktif saat ini.</div>
            </div>
            <div class="d-flex flex-wrap gap-2">
                <a href="submit.html" class="btn btn-primary">Ajukan Judul Sekarang</a>
                <a href="lecturers.html" class="btn btn-outline-secondary">Cek Kuota Dosen</a>
            </div>
        `;
    }

    function renderLecturerPreview(lecturers, hasActivePeriod) {
        if (!hasActivePeriod) {
            lecturerPreviewListEl.innerHTML = '<div class="alert alert-warning mb-0">Daftar dosen tidak tersedia karena tidak ada periode aktif.</div>';
            return;
        }

        if (!Array.isArray(lecturers) || lecturers.length === 0) {
            lecturerPreviewListEl.innerHTML = '<div class="text-secondary">Belum ada dosen aktif pada periode ini.</div>';
            return;
        }

        lecturerPreviewListEl.innerHTML = lecturers.map((lecturer) => {
            const quota = Number(lecturer.quota) || 0;
            const approved = Number(lecturer.approved_count) || 0;
            const remaining = Number(lecturer.remaining_quota) || 0;
            const pct = quota > 0 ? Math.min(100, Math.round((approved / quota) * 100)) : 100;
            const badge = remaining > 0
                ? `<span class="badge text-bg-success">Sisa ${remaining}</span>`
                : '<span class="badge text-bg-secondary">Kuota Penuh</span>';
            const fillClass = remaining <= 0 ? 'is-full' : (pct >= 75 ? 'is-high' : '');

            return `
                <div class="sita-lecturer-quota-card">
                    <div class="d-flex justify-content-between align-items-start gap-2 mb-2">
                        <div>
                            <div class="fw-semibold">${escapeHtml(lecturer.name)}</div>
                            <div class="small text-secondary">${escapeHtml(lecturer.expertise)}</div>
                        </div>
                        ${badge}
                    </div>
                    <div class="d-flex justify-content-between small text-secondary mb-1">
                        <span>Terpakai <strong>${approved}</strong> / ${quota} (${pct}%)</span>
                        <span>Antrean pending: ${Number(lecturer.pending_count) || 0}</span>
                    </div>
                    <div class="sita-quota-bar" role="progressbar" aria-label="Kuota ${escapeHtml(lecturer.name)}" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100">
                        <div class="sita-quota-bar-fill ${fillClass}" style="width: ${pct}%"></div>
                    </div>
                </div>
            `;
        }).join('');
    }

    async function init() {
        let user = null;
        try {
            user = await window.SiTAAuth.requireMahasiswaSession();
        } catch (error) {
            const alertContainer = document.getElementById('dashboardAlert');
            const identityEl = document.getElementById('studentIdentity');
            const activeCard = document.getElementById('activeSubmissionCard');
            const lecturerList = document.getElementById('lecturerPreviewList');
            if (identityEl) {
                identityEl.textContent = 'Gagal memuat data mahasiswa.';
            }
            if (activeCard) {
                activeCard.innerHTML = '<div class="empty-state">Tidak dapat memuat status pengajuan.</div>';
            }
            if (lecturerList) {
                lecturerList.innerHTML = '<div class="empty-state">Tidak dapat memuat data dosen.</div>';
            }
            if (alertContainer) {
                window.SiTAUI.showAlert(
                    alertContainer,
                    'error',
                    error && error.message ? error.message : 'Gagal terhubung ke server.'
                );
            }
            return;
        }
        if (!user) {
            return;
        }

        const student = user.student || {};
        const displayName = student.name || user.username || '-';
        const displayNim = student.nim || '-';
        const displayProdi = student.study_program || '-';
        studentIdentityEl.innerHTML = `
            <span class="sita-student-name">${escapeHtml(displayName)}</span>
            <span class="sita-student-chip">NIM ${escapeHtml(displayNim)}</span>
            <span class="sita-student-prodi">${escapeHtml(displayProdi)}</span>
        `;

        const [submissionsResult, lecturersResult] = await Promise.allSettled([
            window.SiTAApi.get('/submissions/my'),
            window.SiTAApi.get('/lecturers'),
        ]);

        let submissions = [];
        if (submissionsResult.status === 'fulfilled') {
            submissions = submissionsResult.value.data || [];
        } else {
            showAlert(alertHost, submissionsResult.reason.message || 'Gagal memuat riwayat pengajuan.', 'danger');
        }

        let lecturers = [];
        let lecturerPeriod = null;
        let hasActivePeriod = true;
        if (lecturersResult.status === 'fulfilled') {
            const payload = lecturersResult.value.data || {};
            lecturers = Array.isArray(payload.lecturers) ? payload.lecturers : [];
            lecturerPeriod = payload.period || null;
        } else if (lecturersResult.reason && lecturersResult.reason.code === 'NO_ACTIVE_PERIOD') {
            hasActivePeriod = false;
            showAlert(alertHost, lecturersResult.reason.message, 'warning');
        } else {
            showAlert(alertHost, lecturersResult.reason.message || 'Gagal memuat daftar dosen.', 'danger');
        }

        const activeSubmission = resolveActiveSubmission(submissions);
        const latestRejected = resolveLatestActivePeriodRejected(submissions);
        const activePeriodInfo = lecturerPeriod || resolveActivePeriodInfo(submissions);

        renderPeriodBadge(hasActivePeriod, activePeriodInfo);

        if (activeSubmission) {
            statActiveStatusEl.innerHTML = statusBadge(activeSubmission.status);
            statActiveSubtextEl.textContent = statusLabel(activeSubmission.status);
        } else if (latestRejected) {
            statActiveStatusEl.innerHTML = statusBadge('REJECTED');
            statActiveSubtextEl.textContent = 'Dapat mengajukan ulang';
        } else {
            statActiveStatusEl.textContent = 'Belum Ada';
            statActiveSubtextEl.textContent = hasActivePeriod ? 'Siap mengajukan judul' : 'Periode tidak aktif';
        }

        if (hasActivePeriod) {
            const availableCount = lecturers.filter((item) => Number(item.remaining_quota) > 0).length;
            statLecturersEl.textContent = `${lecturers.length} Dosen`;
            statLecturerSubtextEl.textContent = `${availableCount} dosen masih memiliki sisa kuota`;
        } else {
            statLecturersEl.textContent = '-';
            statLecturerSubtextEl.textContent = 'Periode tidak aktif';
        }

        statTotalSubmissionsEl.textContent = String(submissions.length);

        renderActiveSubmissionPanel(activeSubmission, latestRejected);
        renderLecturerPreview(lecturers, hasActivePeriod);
    }

    init();
})();
