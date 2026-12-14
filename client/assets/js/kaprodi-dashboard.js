(() => {
    const {
        escapeHtml,
        showAlert,
        statusBadge,
        formatDateTime,
        studentAvatarHtml,
    } = window.SiTAUi;

    window.SiTAAuth.mountKaprodiNavbar('dashboard');

    const alertHost = document.getElementById('dashboardAlert');
    const periodDateRangeEl = document.getElementById('periodDateRange');
    const periodBadgeHost = document.getElementById('periodBadgeHost');
    const statTotalEl = document.getElementById('statTotal');
    const statPendingInlineEl = document.getElementById('statPendingInline');
    const statApprovedInlineEl = document.getElementById('statApprovedInline');
    const statRejectedInlineEl = document.getElementById('statRejectedInline');
    const statPendingEl = document.getElementById('statPending');
    const statSubmissionsSummaryEl = document.getElementById('statSubmissionsSummary');
    const statQuotaEl = document.getElementById('statQuota');
    const statQuotaBarEl = document.getElementById('statQuotaBar');
    const statQuotaProgressEl = document.getElementById('statQuotaProgress');
    const statQuotaRemainingEl = document.getElementById('statQuotaRemaining');
    const statQuotaPercentEl = document.getElementById('statQuotaPercent');
    const statLecturersEl = document.getElementById('statLecturers');
    const statStudentsEl = document.getElementById('statStudents');
    const pendingQueueBadgeEl = document.getElementById('pendingQueueBadge');
    const pendingQueueMetaEl = document.getElementById('pendingQueueMeta');
    const pendingSubmissionsListEl = document.getElementById('pendingSubmissionsList');
    const lecturerQuotaMetaEl = document.getElementById('lecturerQuotaMeta');
    const lecturerQuotaSummaryEl = document.getElementById('lecturerQuotaSummary');

    const checkCircleIcon = `
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16" aria-hidden="true">
            <path d="M2.5 8a5.5 5.5 0 0 1 8.25-4.764.5.5 0 0 0 .5-.866A6.5 6.5 0 1 0 14.5 8a.5.5 0 0 0-1 0 5.5 5.5 0 1 1-11 0"/>
            <path d="M15.354 3.354a.5.5 0 0 0-.708-.708L8 9.293 5.354 6.646a.5.5 0 1 0-.708.708l3 3a.5.5 0 0 0 .708 0z"/>
        </svg>`;

    function renderSummary(summary) {
        const period = summary.period || {};
        periodBadgeHost.innerHTML = `<span class="badge text-bg-primary fs-6">Periode Aktif: ${escapeHtml(period.name)} (${escapeHtml(period.code)})</span>`;
        periodDateRangeEl.textContent = `Rentang periode: ${period.start_date || '-'} s.d. ${period.end_date || '-'}`;

        const subs = summary.submissions || {};
        const quota = summary.quota || {};
        const lecturers = summary.lecturers || {};
        const students = summary.students || {};

        const totalSubmissions = Number(subs.total ?? 0);
        const pending = Number(subs.pending ?? 0);
        const approved = Number(subs.approved ?? 0);
        const rejected = Number(subs.rejected ?? 0);

        statTotalEl.textContent = String(totalSubmissions);
        statPendingInlineEl.textContent = String(pending);
        statApprovedInlineEl.textContent = String(approved);
        statRejectedInlineEl.textContent = String(rejected);

        statPendingEl.textContent = String(pending);
        statSubmissionsSummaryEl.textContent = `Dari ${totalSubmissions} pengajuan periode ini`;

        const usedQuota = Number(quota.used ?? 0);
        const totalQuota = Number(quota.total ?? 0);
        const remainingQuota = Number(quota.remaining ?? 0);
        const quotaPct = totalQuota > 0 ? Math.min(100, Math.round((usedQuota / totalQuota) * 100)) : 0;

        statQuotaEl.textContent = `${usedQuota} / ${totalQuota}`;
        statQuotaRemainingEl.textContent = `Sisa ${remainingQuota} kuota`;
        statQuotaPercentEl.textContent = `${quotaPct}% terpakai`;
        statQuotaBarEl.style.width = `${quotaPct}%`;
        statQuotaProgressEl.setAttribute('aria-valuenow', String(quotaPct));

        const activeLecturers = Number(lecturers.active ?? 0);
        const totalLecturers = Number(lecturers.total ?? 0);
        statLecturersEl.textContent = `${activeLecturers} dosen aktif`;
        statStudentsEl.textContent = `${totalLecturers} dosen terdaftar • ${Number(students.total ?? 0)} mahasiswa`;
    }

    function renderPendingQueue(submissions) {
        const list = Array.isArray(submissions) ? submissions : [];

        pendingQueueBadgeEl.textContent = `${list.length} menunggu`;
        pendingQueueBadgeEl.className = `badge rounded-pill ${list.length > 0 ? 'text-bg-warning text-dark' : 'text-bg-success'}`;

        if (list.length === 0) {
            pendingQueueMetaEl.textContent = '';
            pendingSubmissionsListEl.innerHTML = `
                <div class="sita-empty-state">
                    ${checkCircleIcon}
                    <div class="fw-semibold text-body">Tidak ada pengajuan yang menunggu</div>
                    <div class="small">Semua pengajuan pada periode aktif sudah ditindaklanjuti.</div>
                </div>
            `;
            return;
        }

        const visibleSubmissions = list.slice(0, 5);
        pendingQueueMetaEl.textContent = list.length > visibleSubmissions.length
            ? `Menampilkan ${visibleSubmissions.length} dari ${list.length} pengajuan terbaru`
            : `${list.length} pengajuan siap ditinjau`;

        pendingSubmissionsListEl.innerHTML = visibleSubmissions.map((item) => {
            const student = item.student || {};
            const lecturer = item.lecturer || {};
            const inactiveBadge = lecturer.is_active === false
                ? '<span class="badge text-bg-secondary ms-1">Dosen Nonaktif</span>'
                : '';

            return `
                <div class="sita-review-item">
                    <div class="d-flex gap-3">
                        ${studentAvatarHtml(student.name, student.photo)}
                        <div class="sita-review-body">
                            <div class="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-1">
                                <div class="fw-semibold sita-review-title">${escapeHtml(item.title)}</div>
                                ${statusBadge(item.status)}
                            </div>
                            <div class="small text-secondary">
                                <span class="sita-review-label">Mahasiswa</span>
                                <strong>${escapeHtml(student.name)}</strong> (${escapeHtml(student.nim)})
                            </div>
                            <div class="small text-secondary">
                                <span class="sita-review-label">Dosen</span>
                                ${escapeHtml(lecturer.name)}${inactiveBadge}
                            </div>
                            <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mt-2">
                                <span class="small text-secondary">Diajukan ${escapeHtml(formatDateTime(item.submitted_at))}</span>
                                <a href="submissions.html?status=PENDING" class="btn btn-sm btn-outline-primary">Tinjau Pengajuan</a>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        }).join('');
    }

    function renderLecturerQuotas(lecturers) {
        if (!Array.isArray(lecturers) || lecturers.length === 0) {
            lecturerQuotaMetaEl.textContent = '';
            lecturerQuotaSummaryEl.innerHTML = `
                <div class="sita-empty-state">
                    <div class="fw-semibold text-body">Belum ada data dosen</div>
                    <div class="small">Atur dosen dan kuota melalui menu Dosen &amp; Kuota.</div>
                </div>
            `;
            return;
        }

        const fullQuotaCount = lecturers.filter((lecturer) => (Number(lecturer.remaining_quota) || 0) <= 0).length;
        lecturerQuotaMetaEl.textContent = fullQuotaCount > 0
            ? `${lecturers.length} dosen • ${fullQuotaCount} kuota penuh`
            : `${lecturers.length} dosen • semua memiliki sisa kuota`;

        lecturerQuotaSummaryEl.innerHTML = lecturers.map((lecturer) => {
            const quota = Number(lecturer.quota) || 0;
            const approved = Number(lecturer.approved_count) || 0;
            const pending = Number(lecturer.pending_count) || 0;
            const remaining = Number(lecturer.remaining_quota) || 0;
            const pct = quota > 0 ? Math.min(100, Math.round((approved / quota) * 100)) : 100;
            const activeBadge = lecturer.is_active
                ? '<span class="badge text-bg-success">Aktif</span>'
                : '<span class="badge text-bg-secondary">Nonaktif</span>';
            const remainingLabel = remaining > 0
                ? `<span class="fw-semibold text-success">Sisa ${remaining}</span>`
                : '<span class="fw-semibold text-danger">Kuota penuh</span>';

            return `
                <div class="border rounded-3 p-3 mb-2">
                    <div class="d-flex justify-content-between align-items-start gap-2 mb-1">
                        <div>
                            <div class="fw-semibold">${escapeHtml(lecturer.name)}</div>
                            <div class="small text-secondary">${escapeHtml(lecturer.expertise)}</div>
                        </div>
                        ${activeBadge}
                    </div>
                    <div class="d-flex justify-content-between small mb-1">
                        <span class="text-secondary">Terpakai <strong class="text-body">${approved}</strong> / ${quota}</span>
                        ${remainingLabel}
                    </div>
                    <div class="progress sita-progress" role="progressbar" aria-label="Penggunaan kuota ${escapeHtml(lecturer.name)}" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100">
                        <div class="progress-bar ${lecturer.is_active ? 'bg-primary' : 'bg-secondary'}" style="width: ${pct}%"></div>
                    </div>
                    <div class="small text-secondary mt-1">${pending} pengajuan PENDING • ${pct}% terpakai</div>
                </div>
            `;
        }).join('');
    }

    async function init() {
        const user = await window.SiTAAuth.requireKaprodiSession();
        if (!user) {
            return;
        }

        const [summaryRes, lecturersRes, pendingRes] = await Promise.allSettled([
            window.SiTAApi.get('/kaprodi/dashboard'),
            window.SiTAApi.get('/kaprodi/lecturers'),
            window.SiTAApi.get('/kaprodi/submissions?status=PENDING'),
        ]);

        if (summaryRes.status === 'fulfilled') {
            renderSummary(summaryRes.value.data);
        } else {
            const reason = summaryRes.reason;
            periodBadgeHost.innerHTML = '<span class="badge text-bg-danger fs-6">Tidak Ada Periode Aktif</span>';
            periodDateRangeEl.textContent = 'Periode aktif belum disiapkan di database.';
            [statTotalEl, statPendingInlineEl, statApprovedInlineEl, statRejectedInlineEl, statPendingEl, statQuotaEl, statLecturersEl]
                .forEach((element) => { element.textContent = '–'; });
            statSubmissionsSummaryEl.textContent = 'Statistik tidak tersedia';
            statQuotaRemainingEl.textContent = '';
            statQuotaPercentEl.textContent = '';
            statStudentsEl.textContent = '';
            showAlert(alertHost, reason.message || 'Gagal memuat statistik dashboard.', reason.code === 'NO_ACTIVE_PERIOD' ? 'warning' : 'danger');
        }

        if (pendingRes.status === 'fulfilled') {
            renderPendingQueue(pendingRes.value.data || []);
        } else {
            pendingQueueBadgeEl.textContent = 'Tidak tersedia';
            pendingQueueBadgeEl.className = 'badge rounded-pill text-bg-secondary';
            pendingQueueMetaEl.textContent = '';
            pendingSubmissionsListEl.innerHTML = '<div class="alert alert-warning mb-0">Antrean pengajuan tidak tersedia saat ini.</div>';
        }

        if (lecturersRes.status === 'fulfilled') {
            const payload = lecturersRes.value.data || {};
            renderLecturerQuotas(Array.isArray(payload.lecturers) ? payload.lecturers : []);
        } else {
            lecturerQuotaMetaEl.textContent = '';
            lecturerQuotaSummaryEl.innerHTML = '<div class="alert alert-warning mb-0">Data kuota dosen tidak tersedia saat ini.</div>';
        }
    }

    init();
})();
