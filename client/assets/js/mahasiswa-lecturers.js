(() => {
    const {
        escapeHtml,
        showAlert,
        statusBadge,
        resolveActiveSubmission,
        resolveActivePeriodInfo,
    } = window.SiTAUi;

    window.SiTAAuth.mountNavbar('lecturers');

    const alertHost = document.getElementById('lecturersAlert');
    const periodBadgeHost = document.getElementById('periodBadgeHost');
    const activeSubmissionBannerEl = document.getElementById('activeSubmissionBanner');
    const searchInput = document.getElementById('lecturerSearch');
    const refreshButton = document.getElementById('refreshLecturersBtn');
    const tableBody = document.getElementById('lecturersTableBody');

    let allLecturers = [];
    let hasActiveSubmission = false;
    let hasActivePeriod = true;

    function renderTable() {
        const keyword = searchInput.value.trim().toLowerCase();
        const filtered = allLecturers.filter((lecturer) => {
            if (!keyword) {
                return true;
            }
            return (
                String(lecturer.name).toLowerCase().includes(keyword)
                || String(lecturer.nidn).toLowerCase().includes(keyword)
                || String(lecturer.expertise).toLowerCase().includes(keyword)
            );
        });

        if (!hasActivePeriod) {
            tableBody.innerHTML = '<tr><td colspan="8" class="text-center py-4 text-secondary">Tidak ada periode tugas akhir yang aktif.</td></tr>';
            return;
        }

        if (filtered.length === 0) {
            tableBody.innerHTML = '<tr><td colspan="8" class="text-center py-4 text-secondary">Tidak ada dosen aktif yang sesuai pencarian.</td></tr>';
            return;
        }

        tableBody.innerHTML = filtered.map((lecturer) => {
            const quota = Number(lecturer.quota) || 0;
            const approved = Number(lecturer.approved_count) || 0;
            const remaining = Number(lecturer.remaining_quota) || 0;
            const pending = Number(lecturer.pending_count) || 0;

            const remainingBadge = remaining > 0
                ? `<span class="badge text-bg-success">${remaining}</span>`
                : '<span class="badge text-bg-secondary">0 (Penuh)</span>';

            let actionHtml;
            if (hasActiveSubmission) {
                actionHtml = '<span class="text-secondary small">Sudah ada pengajuan aktif</span>';
            } else if (remaining <= 0) {
                actionHtml = '<button type="button" class="btn btn-sm btn-outline-secondary" disabled>Kuota Penuh</button>';
            } else {
                actionHtml = `<a href="submit.html?lecturer_id=${encodeURIComponent(lecturer.id)}" class="btn btn-sm btn-primary">Ajukan Judul</a>`;
            }

            return `
                <tr>
                    <td class="fw-semibold">${escapeHtml(lecturer.name)}</td>
                    <td><code>${escapeHtml(lecturer.nidn)}</code></td>
                    <td>${escapeHtml(lecturer.expertise)}</td>
                    <td class="text-center">${quota}</td>
                    <td class="text-center">${approved}</td>
                    <td class="text-center">${remainingBadge}</td>
                    <td class="text-center">${pending}</td>
                    <td class="text-end">${actionHtml}</td>
                </tr>
            `;
        }).join('');
    }

    async function loadData() {
        showAlert(alertHost, '');
        tableBody.innerHTML = '<tr><td colspan="8" class="text-center py-4 text-secondary">Memuat daftar dosen...</td></tr>';

        const [lecturersResult, submissionsResult] = await Promise.allSettled([
            window.SiTAApi.get('/lecturers'),
            window.SiTAApi.get('/submissions/my'),
        ]);

        let activePeriodInfo = null;
        if (submissionsResult.status === 'fulfilled') {
            const submissions = submissionsResult.value.data || [];
            const activeSubmission = resolveActiveSubmission(submissions);
            activePeriodInfo = resolveActivePeriodInfo(submissions);
            hasActiveSubmission = activeSubmission !== null;

            if (activeSubmission) {
                activeSubmissionBannerEl.innerHTML = `
                    <div class="alert alert-info mb-0 d-flex flex-wrap justify-content-between align-items-center gap-2">
                        <div>
                            Anda sudah memiliki pengajuan aktif ${statusBadge(activeSubmission.status)}
                            untuk judul <strong>${escapeHtml(activeSubmission.title)}</strong>.
                            Pembuatan pengajuan baru dinonaktifkan.
                        </div>
                        <a href="submissions.html" class="btn btn-sm btn-outline-primary">Lihat Status</a>
                    </div>
                `;
            } else {
                activeSubmissionBannerEl.innerHTML = '';
            }
        }

        if (lecturersResult.status === 'fulfilled') {
            hasActivePeriod = true;
            const payload = lecturersResult.value.data || {};
            allLecturers = Array.isArray(payload.lecturers) ? payload.lecturers : [];
            activePeriodInfo = payload.period || activePeriodInfo;
            periodBadgeHost.innerHTML = activePeriodInfo
                ? `<span class="badge text-bg-primary fs-6">Periode Aktif: ${escapeHtml(activePeriodInfo.name)} (${escapeHtml(activePeriodInfo.code)})</span>`
                : '<span class="badge text-bg-primary fs-6">Periode Aktif Tersedia</span>';
        } else {
            allLecturers = [];
            if (lecturersResult.reason && lecturersResult.reason.code === 'NO_ACTIVE_PERIOD') {
                hasActivePeriod = false;
                periodBadgeHost.innerHTML = '<span class="badge text-bg-danger fs-6">Tidak Ada Periode Aktif</span>';
                showAlert(alertHost, lecturersResult.reason.message, 'warning');
            } else {
                showAlert(alertHost, lecturersResult.reason.message || 'Gagal memuat daftar dosen.', 'danger');
            }
        }

        renderTable();
    }

    searchInput.addEventListener('input', renderTable);
    refreshButton.addEventListener('click', loadData);

    async function init() {
        const user = await window.SiTAAuth.requireMahasiswaSession();
        if (!user) {
            return;
        }
        await loadData();
    }

    init();
})();
