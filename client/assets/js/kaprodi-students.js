(() => {
    const { escapeHtml, showAlert, setButtonLoading, studentAvatarHtml } = window.SiTAUi;

    window.SiTAAuth.mountKaprodiNavbar('students');

    const alertHost = document.getElementById('studentsAlert');
    const searchInput = document.getElementById('studentSearch');
    const refreshBtn = document.getElementById('refreshStudentsBtn');
    const tableBody = document.getElementById('studentsTableBody');

    const openAddBtn = document.getElementById('openAddStudentBtn');
    const addModalEl = document.getElementById('addStudentModal');
    const addModal = new bootstrap.Modal(addModalEl);
    const addForm = document.getElementById('addStudentForm');
    const addAlert = document.getElementById('addStudentAlert');
    const addSubmitBtn = document.getElementById('addStudentSubmitBtn');

    const editModalEl = document.getElementById('editStudentModal');
    const editModal = new bootstrap.Modal(editModalEl);
    const editForm = document.getElementById('editStudentForm');
    const editAlert = document.getElementById('editStudentAlert');
    const editSubmitBtn = document.getElementById('editStudentSubmitBtn');

    let students = [];

    function renderTable() {
        const keyword = searchInput.value.trim().toLowerCase();
        const filtered = students.filter((item) => {
            if (!keyword) {
                return true;
            }
            return (
                String(item.nim).toLowerCase().includes(keyword)
                || String(item.name).toLowerCase().includes(keyword)
                || String(item.username).toLowerCase().includes(keyword)
                || String(item.study_program).toLowerCase().includes(keyword)
            );
        });

        if (filtered.length === 0) {
            tableBody.innerHTML = '<tr><td colspan="6" class="text-center py-4 text-secondary">Tidak ada data mahasiswa yang sesuai.</td></tr>';
            return;
        }

        tableBody.innerHTML = filtered.map((student) => {
            const activeBadge = student.is_active
                ? '<span class="badge text-bg-success">Aktif</span>'
                : '<span class="badge text-bg-secondary">Nonaktif</span>';

            return `
                <tr>
                    <td><code>${escapeHtml(student.nim)}</code></td>
                    <td class="fw-semibold">
                        <div class="d-flex align-items-center gap-2">
                            ${studentAvatarHtml(student.name, student.photo, 'sita-avatar-sm')}
                            <span>${escapeHtml(student.name)}</span>
                        </div>
                    </td>
                    <td>${escapeHtml(student.username)}</td>
                    <td>${escapeHtml(student.study_program)}</td>
                    <td class="text-center">${activeBadge}</td>
                    <td class="text-end">
                        <button
                            type="button"
                            class="btn btn-sm btn-outline-primary edit-student-btn"
                            data-student-id="${escapeHtml(student.id)}"
                        >
                            Edit Data
                        </button>
                    </td>
                </tr>
            `;
        }).join('');
    }

    async function loadStudents() {
        tableBody.innerHTML = '<tr><td colspan="6" class="text-center py-4 text-secondary">Memuat data mahasiswa...</td></tr>';
        try {
            const response = await window.SiTAApi.get('/kaprodi/students');
            students = response.data || [];
            renderTable();
        } catch (error) {
            students = [];
            tableBody.innerHTML = '<tr><td colspan="6" class="text-center py-4 text-secondary">Gagal memuat data mahasiswa.</td></tr>';
            showAlert(alertHost, error.message || 'Gagal memuat data mahasiswa.', 'danger');
        }
    }

    openAddBtn.addEventListener('click', () => {
        addForm.reset();
        addForm.classList.remove('was-validated');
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
            username: document.getElementById('addUsername').value.trim(),
            password: document.getElementById('addPassword').value,
            nim: document.getElementById('addNim').value.trim(),
            name: document.getElementById('addName').value.trim(),
            study_program: document.getElementById('addStudyProgram').value.trim(),
        };

        setButtonLoading(addSubmitBtn, true, 'Menyimpan...');
        try {
            await window.SiTAApi.post('/kaprodi/students', payload);
            addModal.hide();
            showAlert(alertHost, `Akun mahasiswa ${payload.name} (${payload.nim}) berhasil dibuat.`, 'success');
            await loadStudents();
        } catch (error) {
            showAlert(addAlert, error.message || 'Gagal membuat akun mahasiswa.', 'danger');
        } finally {
            setButtonLoading(addSubmitBtn, false);
        }
    });

    tableBody.addEventListener('click', (event) => {
        const button = event.target.closest('.edit-student-btn');
        if (!button) {
            return;
        }
        const studentId = Number(button.dataset.studentId);
        const student = students.find((item) => Number(item.id) === studentId);
        if (!student) {
            return;
        }

        editForm.classList.remove('was-validated');
        showAlert(editAlert, '');
        document.getElementById('editStudentId').value = String(student.id);
        document.getElementById('editUsernameDisplay').value = student.username;
        document.getElementById('editNim').value = student.nim;
        document.getElementById('editName').value = student.name;
        document.getElementById('editStudyProgram').value = student.study_program;
        editModal.show();
    });

    editForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        showAlert(editAlert, '');

        if (!editForm.checkValidity()) {
            editForm.classList.add('was-validated');
            return;
        }

        const studentId = Number(document.getElementById('editStudentId').value);
        const payload = {
            nim: document.getElementById('editNim').value.trim(),
            name: document.getElementById('editName').value.trim(),
            study_program: document.getElementById('editStudyProgram').value.trim(),
        };

        setButtonLoading(editSubmitBtn, true, 'Menyimpan...');
        try {
            await window.SiTAApi.put(`/kaprodi/students/${studentId}`, payload);
            editModal.hide();
            showAlert(alertHost, `Data mahasiswa ${payload.name} berhasil diperbarui.`, 'success');
            await loadStudents();
        } catch (error) {
            showAlert(editAlert, error.message || 'Gagal memperbarui data mahasiswa.', 'danger');
        } finally {
            setButtonLoading(editSubmitBtn, false);
        }
    });

    searchInput.addEventListener('input', renderTable);
    refreshBtn.addEventListener('click', () => {
        showAlert(alertHost, '');
        loadStudents();
    });

    async function init() {
        const user = await window.SiTAAuth.requireKaprodiSession();
        if (!user) {
            return;
        }
        await loadStudents();
    }

    init();
})();
