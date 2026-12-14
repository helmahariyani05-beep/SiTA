(() => {
    const {
        escapeHtml,
        showAlert,
        statusBadge,
        statusLabel,
        formatDateTime,
        resolveActiveSubmission,
        resolveLatestActivePeriodRejected,
    } = window.SiTAUi;

    window.SiTAAuth.mountNavbar('submissions');

    const alertHost = document.getElementById('submissionsAlert');
    const headerActionHost = document.getElementById('headerActionHost');
    const submissionsListEl = document.getElementById('submissionsList');

    function handleCreatedNotice() {
        const params = new URLSearchParams(window.location.search);
        if (params.get('created') === '1') {
            showAlert(alertHost, 'Pengajuan judul tugas akhir berhasil dikirim dan berstatus PENDING.', 'success');
        }
    }

    function renderHistoryTimeline(history) {
        if (!Array.isArray(history) || history.length === 0) {
            return '<div class="small text-secondary">Belum ada catatan riwayat.</div>';
        }

        return `
            <div class="sita-timeline mt-2">
                ${history.map((entry) => {
                    const transitionText = entry.old_status
                        ? `${escapeHtml(entry.old_status)} → ${escapeHtml(entry.new_status)}`
                        : `Dibuat (${escapeHtml(entry.new_status)})`;

                    return `
                        <div class="sita-timeline-item">
                            <div class="d-flex flex-wrap justify-content-between gap-2">
                                <span class="fw-semibold small">${transitionText}</span>
                                <span class="text-secondary small">${escapeHtml(formatDateTime(entry.created_at))}</span>
                            </div>
                            <div class="small text-secondary">
                                Oleh: ${escapeHtml(entry.changed_by_username)}
                                ${entry.note ? ` — ${escapeHtml(entry.note)}` : ''}
                            </div>
                        </div>
                    `;
                }).join('')}
            </div>
        `;
    }

    function renderSubmissions(submissions) {
        if (!Array.isArray(submissions) || submissions.length === 0) {
            headerActionHost.innerHTML = '<a href="submit.html" class="btn btn-primary">Ajukan Judul</a>';
            submissionsListEl.innerHTML = `
                <div class="sita-card p-4 text-center">
                    <p class="text-secondary mb-3">Anda belum memiliki pengajuan judul tugas akhir.</p>
                    <a href="submit.html" class="btn btn-primary">Ajukan Judul Pertama Anda</a>
                </div>
            `;
            return;
        }

        const activeSubmission = resolveActiveSubmission(submissions);
        const latestRejected = resolveLatestActivePeriodRejected(submissions);

        if (!activeSubmission && latestRejected) {
            headerActionHost.innerHTML = '<a href="submit.html" class="btn btn-primary">Ajukan Ulang Judul</a>';
        } else if (!activeSubmission) {
            headerActionHost.innerHTML = '<a href="submit.html" class="btn btn-primary">Ajukan Judul</a>';
        } else {
            headerActionHost.innerHTML = '';
        }

        submissionsListEl.innerHTML = submissions.map((item) => {
            const periodBadge = item.period && item.period.is_active
                ? '<span class="badge text-bg-primary">Periode Aktif</span>'
                : '<span class="badge text-bg-light text-secondary border">Periode Selesai</span>';

            const lecturerInactiveBadge = item.lecturer && item.lecturer.is_active === false
                ? ' <span class="badge text-bg-secondary">Dosen Nonaktif</span>'
                : '';

            const rejectionBlock = item.status === 'REJECTED'
                ? `
                    <div class="alert alert-danger mt-3 mb-3">
                        <div class="fw-semibold small mb-1">Alasan Penolakan Kaprodi:</div>
                        <div class="sita-pre-wrap">${escapeHtml(item.rejection_reason || '-')}</div>
                    </div>
                `
                : '';

            const approvedNote = item.status === 'APPROVED'
                ? '<div class="alert alert-success small mt-3 mb-3">Pengajuan ini telah disetujui dan bersifat final (tidak dapat dibatalkan).</div>'
                : '';

            const inactivePendingNote = item.status === 'PENDING' && item.lecturer && item.lecturer.is_active === false
                ? '<div class="alert alert-warning small mt-3 mb-3">Dosen pembimbing yang dipilih saat ini nonaktif, sehingga pengajuan ini tidak dapat disetujui dan menunggu penolakan oleh Kaprodi agar Anda dapat mengajukan ulang.</div>'
                : '';

            return `
                <article class="sita-card p-4 mb-3">
                    <div class="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-2">
                        <div>
                            <div class="d-flex flex-wrap align-items-center gap-2 mb-1">
                                ${statusBadge(item.status)}
                                ${periodBadge}
                                <span class="small text-secondary">${escapeHtml(statusLabel(item.status))}</span>
                            </div>
                            <h2 class="h5 fw-bold mb-0">${escapeHtml(item.title)}</h2>
                        </div>
                        <div class="text-md-end small text-secondary">
                            <div>Diajukan: ${escapeHtml(formatDateTime(item.submitted_at))}</div>
                            <div>Diperbarui: ${escapeHtml(formatDateTime(item.updated_at))}</div>
                        </div>
                    </div>

                    <div class="row g-2 small text-secondary mb-3">
                        <div class="col-md-6">
                            Dosen Pembimbing: <strong class="text-dark">${escapeHtml(item.lecturer.name)}</strong> (${escapeHtml(item.lecturer.nidn)})${lecturerInactiveBadge}
                        </div>
                        <div class="col-md-6">
                            Periode: <strong class="text-dark">${escapeHtml(item.period.name)}</strong> (${escapeHtml(item.period.code)})
                        </div>
                    </div>

                    <div class="border rounded-3 p-3 bg-light mb-3">
                        <div class="small fw-semibold text-secondary mb-1">Deskripsi Usulan</div>
                        <div class="sita-pre-wrap small">${escapeHtml(item.description)}</div>
                    </div>

                    ${rejectionBlock}
                    ${approvedNote}
                    ${inactivePendingNote}

                    <div class="pt-2 border-top">
                        <div class="small fw-semibold text-secondary mb-1">Riwayat Status</div>
                        ${renderHistoryTimeline(item.history)}
                    </div>
                </article>
            `;
        }).join('');
    }

    async function init() {
        const user = await window.SiTAAuth.requireMahasiswaSession();
        if (!user) {
            return;
        }

        handleCreatedNotice();

        try {
            const response = await window.SiTAApi.get('/submissions/my');
            renderSubmissions(response.data || []);
        } catch (error) {
            submissionsListEl.innerHTML = '';
            showAlert(alertHost, error.message || 'Gagal memuat riwayat pengajuan.', 'danger');
        }
    }

    init();
})();
