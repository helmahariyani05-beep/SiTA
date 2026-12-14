(() => {
    function escapeHtml(value) {
        if (value === null || value === undefined) {
            return '';
        }
        return String(value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function showAlert(container, message, type = 'danger') {
        if (!container) {
            return;
        }
        if (!message) {
            container.innerHTML = '';
            return;
        }
        container.innerHTML = `
            <div class="alert alert-${escapeHtml(type)} alert-dismissible fade show" role="alert">
                <div>${escapeHtml(message)}</div>
                <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Tutup"></button>
            </div>
        `;
    }

    function statusBadge(status) {
        switch (status) {
            case 'APPROVED':
                return '<span class="badge text-bg-success">APPROVED</span>';
            case 'REJECTED':
                return '<span class="badge text-bg-danger">REJECTED</span>';
            case 'PENDING':
            default:
                return '<span class="badge text-bg-warning text-dark">PENDING</span>';
        }
    }

    function statusLabel(status) {
        switch (status) {
            case 'APPROVED':
                return 'Disetujui';
            case 'REJECTED':
                return 'Ditolak';
            case 'PENDING':
            default:
                return 'Menunggu Persetujuan';
        }
    }

    function formatDateTime(dateString) {
        if (!dateString) {
            return '-';
        }
        const normalized = String(dateString).replace(' ', 'T');
        const parsed = new Date(normalized);
        if (Number.isNaN(parsed.getTime())) {
            return String(dateString);
        }
        return parsed.toLocaleString('id-ID', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        });
    }

    function resolveActiveSubmission(submissions) {
        if (!Array.isArray(submissions)) {
            return null;
        }
        return submissions.find(
            (item) => item.period && item.period.is_active && (item.status === 'PENDING' || item.status === 'APPROVED')
        ) || null;
    }

    function resolveLatestActivePeriodRejected(submissions) {
        if (!Array.isArray(submissions)) {
            return null;
        }
        return submissions.find(
            (item) => item.period && item.period.is_active && item.status === 'REJECTED'
        ) || null;
    }

    function resolveActivePeriodInfo(submissions) {
        if (!Array.isArray(submissions)) {
            return null;
        }
        const match = submissions.find((item) => item.period && item.period.is_active);
        return match ? match.period : null;
    }

    function setButtonLoading(button, isLoading, loadingText = 'Memproses...') {
        if (!button) {
            return;
        }
        if (isLoading) {
            button.dataset.originalHtml = button.innerHTML;
            button.disabled = true;
            button.innerHTML = `<span class="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>${escapeHtml(loadingText)}`;
        } else {
            button.disabled = false;
            if (button.dataset.originalHtml) {
                button.innerHTML = button.dataset.originalHtml;
                delete button.dataset.originalHtml;
            }
        }
    }

    function studentAvatarHtml(name, photo, extraClass = '') {
        const words = String(name || '').trim().split(/\s+/).filter(Boolean);
        const initials = words.slice(0, 2).map((word) => word.charAt(0)).join('').toUpperCase() || '?';
        const filename = typeof photo === 'string' ? photo.trim() : '';
        const classSuffix = extraClass ? ` ${extraClass}` : '';

        if (filename !== '') {
            const base = window.SiTAApi && window.SiTAApi.CLIENT_BASE ? window.SiTAApi.CLIENT_BASE : '';
            const photoUrl = `${base}/assets/uploads/profiles/${encodeURIComponent(filename)}`;
            return `<span class="sita-avatar sita-has-photo${classSuffix}" style="background-image: url('${escapeHtml(photoUrl)}')" aria-hidden="true"></span>`;
        }

        return `<span class="sita-avatar${classSuffix}" aria-hidden="true">${escapeHtml(initials)}</span>`;
    }

    window.SiTAUi = {
        escapeHtml,
        showAlert,
        statusBadge,
        statusLabel,
        formatDateTime,
        resolveActiveSubmission,
        resolveLatestActivePeriodRejected,
        resolveActivePeriodInfo,
        setButtonLoading,
        studentAvatarHtml,
    };
})();
