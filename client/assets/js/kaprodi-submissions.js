(() => {
    const {
        escapeHtml,
        showAlert,
        statusBadge,
        statusLabel,
        formatDateTime,
        setButtonLoading,
        studentAvatarHtml,
    } = window.SiTAUi;

    window.SiTAAuth.mountKaprodiNavbar('submissions');

    const alertHost = document.getElementById('submissionsAlert');
    const periodBadgeHost = document.getElementById('periodBadgeHost');
    const filterGroup = document.getElementById('statusFilterGroup');
    const searchInput = document.getElementById('submissionSearch');
    const refreshBtn = document.getElementById('refreshSubmissionsBtn');
    const submissionsListEl = document.getElementById('submissionsList');

    const detailModal = new bootstrap.Modal(document.getElementById('detailModal'));
    const detailModalBody = document.getElementById('detailModalBody');

    const approveModal = new bootstrap.Modal(document.getElementById('approveModal'));
    const approveModalAlert = document.getElementById('approveModalAlert');
    const confirmApproveBtn = document.getElementById('confirmApproveBtn');

    const rejectModal = new bootstrap.Modal(document.getElementById('rejectModal'));
    const rejectForm = document.getElementById('rejectForm');
    const rejectModalAlert = document.getElementById('rejectModalAlert');
    const rejectionReasonInput = document.getElementById('rejectionReason');
    const rejectReasonCounter = document.getElementById('rejectReasonCounter');
    const confirmRejectBtn = document.getElementById('confirmRejectBtn');

    let activeFilter = resolveInitialStatus();
    let submissions = [];
    let selectedApproveId = null;

    function resolveInitialStatus() {
        const statusParam = new URLSearchParams(window.location.search).get('status');
        const normalized = statusParam ? statusParam.toUpperCase() : 'PENDING';
        return ['PENDING', 'APPROVED', 'REJECTED', 'ALL'].includes(normalized) ? normalized : 'PENDING';
    }

    function updateFilterButtons() {
        filterGroup.querySelectorAll('button[data-status]').forEach((btn) => {
            const isActive = btn.dataset.status === activeFilter;
            btn.classList.toggle('btn-primary', isActive);
            btn.classList.toggle('btn-outline-primary', !isActive);
        });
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

    function renderList() {
        const keyword = searchInput.value.trim().toLowerCase();
        const filtered = submissions.filter((item) => {
            if (!keyword) {
                return true;
            }
            return (
                String(item.title).toLowerCase().includes(keyword)
                || String(item.student?.name || '').toLowerCase().includes(keyword)
                || String(item.student?.nim || '').toLowerCase().includes(keyword)
                || String(item.lecturer?.name || '').toLowerCase().includes(keyword)
            );
        });

        if (filtered.length === 0) {
            submissionsListEl.innerHTML = `
                <div class="sita-card p-4 text-center text-secondary">
                    Tidak ada pengajuan${activeFilter !== 'ALL' ? ` berstatus ${escapeHtml(activeFilter)}` : ''} pada periode aktif.
                </div>
            `;
            return;
        }

        submissionsListEl.innerHTML = filtered.map((item) => {
            const lecturerActive = item.lecturer ? Boolean(item.lecturer.is_active) : false;
            const lecturerBadge = lecturerActive
                ? ''
                : ' <span class="badge text-bg-secondary">Dosen Nonaktif</span>';

            const inactiveWarning = item.status === 'PENDING' && !lecturerActive
                ? '<div class="alert alert-warning small mt-3 mb-0">Dosen pembimbing berstatus nonaktif. Pengajuan ini tidak dapat disetujui dan harus ditolak oleh Kaprodi.</div>'
                : '';

            const rejectionInfo = item.status === 'REJECTED'
                ? `<div class="alert alert-danger small mt-3 mb-0"><strong>Alasan Penolakan:</strong> ${escapeHtml(item.rejection_reason || '-')}</div>`
                : '';

            const actionButtons = item.status === 'PENDING'
                ? `
                    <button
                        type="button"
                        class="btn btn-sm btn-success approve-btn"
                        data-id="${escapeHtml(item.id)}"
                        ${lecturerActive ? '' : 'disabled title="Dosen nonaktif tidak dapat menerima persetujuan baru"'}
                    >
                        Setujui
                    </button>
                    <button
                        type="button"
                        class="btn btn-sm btn-danger reject-btn"
                        data-id="${escapeHtml(item.id)}"
                    >
                        Tolak
                    </button>
                `
                : '';

            return `
                <article class="sita-card p-4 mb-3">
                    <div class="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-2">
                        <div>
                            <div class="d-flex flex-wrap align-items-center gap-2 mb-1">
                                ${statusBadge(item.status)}
                                <span class="small text-secondary">${escapeHtml(statusLabel(item.status))}</span>
                                <span class="small text-secondary">&bull; #${escapeHtml(item.id)}</span>
                            </div>
                            <h2 class="h5 fw-bold mb-0">${escapeHtml(item.title)}</h2>
                        </div>
                        <div class="d-flex flex-wrap gap-2">
                            <button type="button" class="btn btn-sm btn-outline-primary detail-btn" data-id="${escapeHtml(item.id)}">
                                Detail &amp; Riwayat
                            </button>
                            ${actionButtons}
                        </div>
                    </div>

                    <div class="row g-2 small text-secondary">
                        <div class="col-md-4 d-flex align-items-center gap-2">
                            ${studentAvatarHtml(item.student.name, item.student.photo, 'sita-avatar-sm')}
                            <div>Mahasiswa: <strong class="text-dark">${escapeHtml(item.student.name)}</strong> (${escapeHtml(item.student.nim)})</div>
                        </div>
                        <div class="col-md-4">
                            Dosen: <strong class="text-dark">${escapeHtml(item.lecturer.name)}</strong>${lecturerBadge}
                        </div>
                        <div class="col-md-4 text-md-end">
                            Diajukan: ${escapeHtml(formatDateTime(item.submitted_at))}
                        </div>
                    </div>

                    ${inactiveWarning}
                    ${rejectionInfo}
                </article>
            `;
        }).join('');
    }

    async function loadPeriodBadge() {
        try {
            const dash = await window.SiTAApi.get('/kaprodi/dashboard');
            const period = dash.data && dash.data.period;
            if (period) {
                periodBadgeHost.innerHTML = `<span class="badge text-bg-primary fs-6">Periode: ${escapeHtml(period.name)} (${escapeHtml(period.code)})</span>`;
            }
        } catch (error) {
            if (error.code === 'NO_ACTIVE_PERIOD') {
                periodBadgeHost.innerHTML = '<span class="badge text-bg-danger fs-6">Tidak Ada Periode Aktif</span>';
            }
        }
    }

    async function loadSubmissions() {
        updateFilterButtons();
        submissionsListEl.innerHTML = '<div class="sita-card p-4 text-secondary">Memuat daftar pengajuan...</div>';

        const endpoint = activeFilter === 'ALL'
            ? '/kaprodi/submissions'
            : `/kaprodi/submissions?status=${encodeURIComponent(activeFilter)}`;

        try {
            const response = await window.SiTAApi.get(endpoint);
            submissions = response.data || [];
            renderList();
        } catch (error) {
            submissions = [];
            submissionsListEl.innerHTML = '<div class="sita-card p-4 text-secondary">Daftar pengajuan tidak tersedia.</div>';
            showAlert(alertHost, error.message || 'Gagal memuat daftar pengajuan.', error.code === 'NO_ACTIVE_PERIOD' ? 'warning' : 'danger');
        }
    }

    function openDetailModal(item) {
        const lecturerBadge = item.lecturer && item.lecturer.is_active
            ? '<span class="badge text-bg-success ms-1">Aktif</span>'
            : '<span class="badge text-bg-secondary ms-1">Nonaktif</span>';

        const rejectionBlock = item.status === 'REJECTED'
            ? `
                <div class="alert alert-danger mb-3">
                    <div class="fw-semibold small mb-1">Alasan Penolakan:</div>
                    <div class="sita-pre-wrap">${escapeHtml(item.rejection_reason || '-')}</div>
                </div>
            `
            : '';

        detailModalBody.innerHTML = `
            <div class="d-flex flex-wrap align-items-center gap-2 mb-2">
                ${statusBadge(item.status)}
                <span class="badge text-bg-light text-secondary border">${escapeHtml(item.period.name)} (${escapeHtml(item.period.code)})</span>
            </div>
            <h3 class="h5 fw-bold mb-3">${escapeHtml(item.title)}</h3>

            <div class="row g-2 small mb-3">
                <div class="col-md-6">
                    <div class="border rounded-3 p-3 h-100">
                        <div class="text-secondary mb-2">Mahasiswa</div>
                        <div class="d-flex align-items-center gap-2">
                            ${studentAvatarHtml(item.student.name, item.student.photo)}
                            <div>
                                <div class="fw-semibold">${escapeHtml(item.student.name)}</div>
                                <div>NIM: <code>${escapeHtml(item.student.nim)}</code></div>
                            </div>
                        </div>
                    </div>
                </div>
                <div class="col-md-6">
                    <div class="border rounded-3 p-3 h-100">
                        <div class="text-secondary mb-1">Dosen Pembimbing</div>
                        <div class="fw-semibold">${escapeHtml(item.lecturer.name)}${lecturerBadge}</div>
                        <div>NIDN: <code>${escapeHtml(item.lecturer.nidn)}</code></div>
                    </div>
                </div>
            </div>

            <div class="border rounded-3 p-3 bg-light mb-3">
                <div class="small fw-semibold text-secondary mb-1">Deskripsi Usulan</div>
                <div class="sita-pre-wrap small">${escapeHtml(item.description)}</div>
            </div>

            ${rejectionBlock}

            <div class="small text-secondary mb-3">
                Diajukan: ${escapeHtml(formatDateTime(item.submitted_at))} &bull; Diperbarui: ${escapeHtml(formatDateTime(item.updated_at))}
            </div>

            <div class="border-top pt-3">
                <div class="small fw-semibold text-secondary mb-2">Riwayat Perubahan Status</div>
                ${renderHistoryTimeline(item.history)}
            </div>
        `;
        detailModal.show();
    }

    filterGroup.addEventListener('click', (event) => {
        const btn = event.target.closest('button[data-status]');
        if (!btn) {
            return;
        }
        activeFilter = btn.dataset.status;
        showAlert(alertHost, '');
        loadSubmissions();
    });

    submissionsListEl.addEventListener('click', (event) => {
        const detailBtn = event.target.closest('.detail-btn');
        if (detailBtn) {
            const item = submissions.find((s) => Number(s.id) === Number(detailBtn.dataset.id));
            if (item) {
                openDetailModal(item);
            }
            return;
        }

        const approveBtn = event.target.closest('.approve-btn');
        if (approveBtn) {
            const item = submissions.find((s) => Number(s.id) === Number(approveBtn.dataset.id));
            if (!item) {
                return;
            }
            selectedApproveId = Number(item.id);
            showAlert(approveModalAlert, '');
            document.getElementById('approveTitle').textContent = item.title;
            document.getElementById('approveStudent').textContent = `${item.student.name} (${item.student.nim})`;
            document.getElementById('approveLecturer').textContent = `${item.lecturer.name} (${item.lecturer.nidn})`;
            approveModal.show();
            return;
        }

        const rejectBtn = event.target.closest('.reject-btn');
        if (rejectBtn) {
            const item = submissions.find((s) => Number(s.id) === Number(rejectBtn.dataset.id));
            if (!item) {
                return;
            }
            rejectForm.reset();
            rejectForm.classList.remove('was-validated');
            rejectReasonCounter.textContent = '0 / 500';
            showAlert(rejectModalAlert, '');
            document.getElementById('rejectSubmissionId').value = String(item.id);
            document.getElementById('rejectTitle').textContent = item.title;
            document.getElementById('rejectStudent').textContent = `${item.student.name} (${item.student.nim})`;
            document.getElementById('rejectLecturer').textContent = `${item.lecturer.name} (${item.lecturer.nidn})`;
            rejectModal.show();
        }
    });

    confirmApproveBtn.addEventListener('click', async () => {
        if (!selectedApproveId) {
            return;
        }
        showAlert(approveModalAlert, '');
        setButtonLoading(confirmApproveBtn, true, 'Menyetujui...');
        try {
            // Endpoint approve tidak menerima body.
            const response = await window.SiTAApi.put(`/kaprodi/submissions/${selectedApproveId}/approve`);
            approveModal.hide();
            const title = response.data && response.data.title ? response.data.title : `#${selectedApproveId}`;
            showAlert(alertHost, `Pengajuan "${title}" berhasil disetujui (APPROVED).`, 'success');
            await loadSubmissions();
        } catch (error) {
            showAlert(approveModalAlert, error.message || 'Gagal menyetujui pengajuan.', 'danger');
            if (error.status === 409) {
                await loadSubmissions();
            }
        } finally {
            setButtonLoading(confirmApproveBtn, false);
        }
    });

    rejectionReasonInput.addEventListener('input', () => {
        rejectReasonCounter.textContent = `${rejectionReasonInput.value.length} / 500`;
    });

    rejectForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        showAlert(rejectModalAlert, '');

        const reason = rejectionReasonInput.value.trim();
        if (!rejectForm.checkValidity() || reason === '') {
            rejectForm.classList.add('was-validated');
            return;
        }

        const submissionId = Number(document.getElementById('rejectSubmissionId').value);
        setButtonLoading(confirmRejectBtn, true, 'Menolak...');
        try {
            const response = await window.SiTAApi.put(`/kaprodi/submissions/${submissionId}/reject`, {
                rejection_reason: reason,
            });
            rejectModal.hide();
            const title = response.data && response.data.title ? response.data.title : `#${submissionId}`;
            showAlert(alertHost, `Pengajuan "${title}" berhasil ditolak (REJECTED).`, 'success');
            await loadSubmissions();
        } catch (error) {
            showAlert(rejectModalAlert, error.message || 'Gagal menolak pengajuan.', 'danger');
            if (error.status === 409) {
                await loadSubmissions();
            }
        } finally {
            setButtonLoading(confirmRejectBtn, false);
        }
    });

    searchInput.addEventListener('input', renderList);
    refreshBtn.addEventListener('click', () => {
        showAlert(alertHost, '');
        loadSubmissions();
    });

    async function init() {
        const user = await window.SiTAAuth.requireKaprodiSession();
        if (!user) {
            return;
        }
        await Promise.all([loadPeriodBadge(), loadSubmissions()]);
    }

    init();
})();
