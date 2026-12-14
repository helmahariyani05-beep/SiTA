(() => {
    const { escapeHtml, showAlert, setButtonLoading } = window.SiTAUi;

    window.SiTAAuth.mountKaprodiNavbar('lecturers');

    const alertHost = document.getElementById('lecturersAlert');
    const periodBadgeHost = document.getElementById('periodBadgeHost');
    const searchInput = document.getElementById('lecturerSearch');
    const refreshBtn = document.getElementById('refreshLecturersBtn');
    const tableBody = document.getElementById('lecturersTableBody');

    const openAddBtn = document.getElementById('openAddLecturerBtn');
    const addModal = new bootstrap.Modal(document.getElementById('addLecturerModal'));
    const addForm = document.getElementById('addLecturerForm');
    const addAlert = document.getElementById('addLecturerAlert');
    const addSubmitBtn = document.getElementById('addLecturerSubmitBtn');

    const editModal = new bootstrap.Modal(document.getElementById('editLecturerModal'));
    const editForm = document.getElementById('editLecturerForm');
    const editAlert = document.getElementById('editLecturerAlert');
    const editSubmitBtn = document.getElementById('editLecturerSubmitBtn');

    const quotaModal = new bootstrap.Modal(document.getElementById('quotaModal'));
    const quotaForm = document.getElementById('quotaForm');
    const quotaAlert = document.getElementById('quotaAlert');
    const quotaSubmitBtn = document.getElementById('quotaSubmitBtn');

    let lecturers = [];

    function renderTable() {
        const keyword = searchInput.value.trim().toLowerCase();
        const filtered = lecturers.filter((item) => {
            if (!keyword) {
                return true;
            }
            return (
                String(item.name).toLowerCase().includes(keyword)
                || String(item.nidn).toLowerCase().includes(keyword)
                || String(item.expertise).toLowerCase().includes(keyword)
            );
        });

        if (filtered.length === 0) {
            tableBody.innerHTML = '<tr><td colspan="9" class="text-center py-4 text-secondary">Tidak ada data dosen yang sesuai.</td></tr>';
            return;
        }

        tableBody.innerHTML = filtered.map((lecturer) => {
            const quota = Number(lecturer.quota) || 0;
            const approved = Number(lecturer.approved_count) || 0;
            const remaining = Number(lecturer.remaining_quota) || 0;
            const pending = Number(lecturer.pending_count) || 0;

            const statusBadge = lecturer.is_active
                ? '<span class="badge text-bg-success">Aktif</span>'
                : '<span class="badge text-bg-secondary">Nonaktif</span>';

            const remainingBadge = remaining > 0
                ? `<span class="badge text-bg-primary">${remaining}</span>`
                : '<span class="badge text-bg-secondary">0</span>';

            const toggleLabel = lecturer.is_active ? 'Nonaktifkan' : 'Aktifkan';
            const toggleClass = lecturer.is_active ? 'btn-outline-danger' : 'btn-outline-success';

            return `
                <tr>
                    <td class="fw-semibold">${escapeHtml(lecturer.name)}</td>
                    <td><code>${escapeHtml(lecturer.nidn)}</code></td>
                    <td>${escapeHtml(lecturer.expertise)}</td>
                    <td class="text-center">${statusBadge}</td>
                    <td class="text-center fw-semibold">${quota}</td>
                    <td class="text-center">${approved}</td>
                    <td class="text-center">${remainingBadge}</td>
                    <td class="text-center">${pending}</td>
                    <td class="text-end">
                        <div class="btn-group btn-group-sm" role="group">
                            <button type="button" class="btn btn-outline-primary quota-btn" data-id="${escapeHtml(lecturer.id)}">Atur Kuota</button>
                            <button type="button" class="btn btn-outline-secondary edit-btn" data-id="${escapeHtml(lecturer.id)}">Edit</button>
                            <button type="button" class="btn ${toggleClass} toggle-btn" data-id="${escapeHtml(lecturer.id)}">${toggleLabel}</button>
                        </div>
                    </td>
                </tr>
            `;
        }).join('');
    }

    async function loadLecturers() {
        tableBody.innerHTML = '<tr><td colspan="9" class="text-center py-4 text-secondary">Memuat data dosen...</td></tr>';
        try {
            const response = await window.SiTAApi.get('/kaprodi/lecturers');
            const payload = response.data || {};
            lecturers = Array.isArray(payload.lecturers) ? payload.lecturers : [];
            if (payload.period) {
                periodBadgeHost.innerHTML = `<span class="badge text-bg-primary fs-6">Periode Aktif: ${escapeHtml(payload.period.name)} (${escapeHtml(payload.period.code)})</span>`;
            }
            renderTable();
        } catch (error) {
            lecturers = [];
            if (error.code === 'NO_ACTIVE_PERIOD') {
                periodBadgeHost.innerHTML = '<span class="badge text-bg-danger fs-6">Tidak Ada Periode Aktif</span>';
            }
            tableBody.innerHTML = '<tr><td colspan="9" class="text-center py-4 text-secondary">Data dosen tidak tersedia.</td></tr>';
            showAlert(alertHost, error.message || 'Gagal memuat data dosen.', error.code === 'NO_ACTIVE_PERIOD' ? 'warning' : 'danger');
        }
    }

    openAddBtn.addEventListener('click', () => {
        addForm.reset();
        addForm.classList.remove('was-validated');
        document.getElementById('addLecturerActive').checked = true;
        showAlert(addAlert, '');
        addModal.show();
    });

    addForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        showAlert(addAlert, '');

        if (!addForm.checkValidity()) {
            addForm.classList.add('was-validated');
            return;
        }

        const payload = {
            name: document.getElementById('addLecturerName').value.trim(),
            nidn: document.getElementById('addLecturerNidn').value.trim(),
            expertise: document.getElementById('addLecturerExpertise').value.trim(),
            is_active: document.getElementById('addLecturerActive').checked,
        };

        setButtonLoading(addSubmitBtn, true, 'Menyimpan...');
        try {
            await window.SiTAApi.post('/kaprodi/lecturers', payload);
            addModal.hide();
            showAlert(alertHost, `Dosen ${payload.name} berhasil ditambahkan.`, 'success');
            await loadLecturers();
        } catch (error) {
            showAlert(addAlert, error.message || 'Gagal menambahkan dosen.', 'danger');
        } finally {
            setButtonLoading(addSubmitBtn, false);
        }
    });

    tableBody.addEventListener('click', async (event) => {
        const quotaBtn = event.target.closest('.quota-btn');
        if (quotaBtn) {
            const lecturer = lecturers.find((item) => Number(item.id) === Number(quotaBtn.dataset.id));
            if (!lecturer) {
                return;
            }
            quotaForm.classList.remove('was-validated');
            showAlert(quotaAlert, '');
            document.getElementById('quotaLecturerId').value = String(lecturer.id);
            document.getElementById('quotaLecturerName').textContent = `${lecturer.name} (${lecturer.nidn})`;
            document.getElementById('quotaCurrentValue').textContent = String(lecturer.quota);
            document.getElementById('quotaApprovedCount').textContent = String(lecturer.approved_count);
            document.getElementById('quotaInput').value = String(lecturer.quota);
            quotaModal.show();
            return;
        }

        const editBtn = event.target.closest('.edit-btn');
        if (editBtn) {
            const lecturer = lecturers.find((item) => Number(item.id) === Number(editBtn.dataset.id));
            if (!lecturer) {
                return;
            }
            editForm.classList.remove('was-validated');
            showAlert(editAlert, '');
            document.getElementById('editLecturerId').value = String(lecturer.id);
            document.getElementById('editLecturerName').value = lecturer.name;
            document.getElementById('editLecturerNidn').value = lecturer.nidn;
            document.getElementById('editLecturerExpertise').value = lecturer.expertise;
            document.getElementById('editLecturerActive').checked = Boolean(lecturer.is_active);
            editModal.show();
            return;
        }

        const toggleBtn = event.target.closest('.toggle-btn');
        if (toggleBtn) {
            const lecturer = lecturers.find((item) => Number(item.id) === Number(toggleBtn.dataset.id));
            if (!lecturer) {
                return;
            }
            const nextActive = !Boolean(lecturer.is_active);
            setButtonLoading(toggleBtn, true, '...');
            showAlert(alertHost, '');
            try {
                await window.SiTAApi.put(`/kaprodi/lecturers/${lecturer.id}`, {
                    name: lecturer.name,
                    nidn: lecturer.nidn,
                    expertise: lecturer.expertise,
                    is_active: nextActive,
                });
                const statusLabel = nextActive ? 'diaktifkan' : 'dinonaktifkan';
                showAlert(alertHost, `Dosen ${lecturer.name} berhasil ${statusLabel}.`, 'success');
                await loadLecturers();
            } catch (error) {
                showAlert(alertHost, error.message || 'Gagal mengubah status dosen.', 'danger');
            } finally {
                setButtonLoading(toggleBtn, false);
            }
        }
    });

    editForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        showAlert(editAlert, '');

        if (!editForm.checkValidity()) {
            editForm.classList.add('was-validated');
            return;
        }

        const lecturerId = Number(document.getElementById('editLecturerId').value);
        const payload = {
            name: document.getElementById('editLecturerName').value.trim(),
            nidn: document.getElementById('editLecturerNidn').value.trim(),
            expertise: document.getElementById('editLecturerExpertise').value.trim(),
            is_active: document.getElementById('editLecturerActive').checked,
        };

        setButtonLoading(editSubmitBtn, true, 'Menyimpan...');
        try {
            await window.SiTAApi.put(`/kaprodi/lecturers/${lecturerId}`, payload);
            editModal.hide();
            showAlert(alertHost, `Data dosen ${payload.name} berhasil diperbarui.`, 'success');
            await loadLecturers();
        } catch (error) {
            showAlert(editAlert, error.message || 'Gagal memperbarui data dosen.', 'danger');
        } finally {
            setButtonLoading(editSubmitBtn, false);
        }
    });

    quotaForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        showAlert(quotaAlert, '');

        const quotaRaw = document.getElementById('quotaInput').value.trim();
        const quota = Number(quotaRaw);
        if (!quotaForm.checkValidity() || !Number.isInteger(quota) || quota < 0) {
            quotaForm.classList.add('was-validated');
            return;
        }

        const lecturerId = Number(document.getElementById('quotaLecturerId').value);
        setButtonLoading(quotaSubmitBtn, true, 'Menyimpan...');
        try {
            await window.SiTAApi.put(`/kaprodi/lecturers/${lecturerId}/quota`, { quota });
            quotaModal.hide();
            showAlert(alertHost, `Kuota dosen pada periode aktif berhasil diubah menjadi ${quota}.`, 'success');
            await loadLecturers();
        } catch (error) {
            showAlert(quotaAlert, error.message || 'Gagal mengubah kuota dosen.', 'danger');
        } finally {
            setButtonLoading(quotaSubmitBtn, false);
        }
    });

    searchInput.addEventListener('input', renderTable);
    refreshBtn.addEventListener('click', () => {
        showAlert(alertHost, '');
        loadLecturers();
    });

    async function init() {
        const user = await window.SiTAAuth.requireKaprodiSession();
        if (!user) {
            return;
        }
        await loadLecturers();
    }

    init();
})();
