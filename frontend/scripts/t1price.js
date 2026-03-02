let allUnits = [];
const ROWS_PER_PAGE = 7;
let currentPage = 1;

document.addEventListener('DOMContentLoaded', () => {
    fetchUnitPrices();

    const editForm = document.getElementById('editPriceForm');
    if (editForm) {
        editForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const towerId = document.getElementById('editTowerId').value;
            const unit_number = document.getElementById('editUnitNumber').value;
            const floor = document.getElementById('editUnitFloor').value;
            const status = document.getElementById('editUnitStatus').value;
            const monthly_rent = document.getElementById('editMonthlyRent').value;
            const rent_effective_date = document.getElementById('editRentEffectiveDate').value;

            const payload = {
                status,
                monthly_rent,
                rent_effective_date
            };

            const updateUrl = `http://localhost:3000/api/units/${towerId}/${floor}/${unit_number}`;

            try {
                const response = await fetch(updateUrl, {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(payload),
                });

                if (!response.ok) {
                    const errorData = await response.json();
                    throw new Error(errorData.error || 'Failed to update unit status.');
                }

                alert('Unit status updated successfully!');
                closeEditPriceModal();
                // Refresh the table to show the updated data
                fetchUnitPrices();

            } catch (error) {
                console.error('Error updating unit:', error);
                alert(`Error: ${error.message}`);
            }
        });
    }
});

const API_URL = 'http://localhost:3000/api/units/tower/1';

async function fetchUnitPrices() {
    const tableBody = document.getElementById('price-table-body');
    if (!tableBody) {
        console.error('Element #price-table-body not found.');
        return;
    }

    try {
        const response = await fetch(API_URL);
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        const units = await response.json();
        allUnits = Array.isArray(units) ? units : [];
        renderPriceTable();
        renderPagination();
    } catch (error) {
        console.error('Error fetching unit prices:', error);
        tableBody.innerHTML = `<tr><td colspan="7" style="text-align: center; color: #b00;">Failed to load unit prices.</td></tr>`;
    }
}

function renderPriceTable() {
    const tableBody = document.getElementById('price-table-body');
    tableBody.innerHTML = ''; // Clear the loading message

    if (allUnits.length === 0) {
        tableBody.innerHTML = `<tr><td colspan="7" style="text-align: center;">No unit prices found for this tower.</td></tr>`;
        return;
    }

    const start = (currentPage - 1) * ROWS_PER_PAGE;
    const pageData = allUnits.slice(start, start + ROWS_PER_PAGE);

    pageData.forEach(unit => {
        const row = tableBody.insertRow();

        const formattedRent = `₱${parseFloat(unit.monthly_rent || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
        const formattedDate = unit.rent_effective_date ? new Date(unit.rent_effective_date).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : 'N/A';

        row.insertCell(0).textContent = unit.tower_id || '1';
        row.insertCell(1).textContent = unit.unit_number || 'N/A';
        row.insertCell(2).textContent = unit.floor || 'N/A';
        row.insertCell(3).textContent = unit.status || 'N/A';
        row.insertCell(4).textContent = formattedRent;
        row.insertCell(5).textContent = formattedDate;

        const actionsCell = row.insertCell(6);
        const editBtn = document.createElement('button');
        editBtn.style.cssText = "background: none; border: none; cursor: pointer; color: #5A5A5A; display: flex; align-items: center; justify-content: center;";
        editBtn.title = "Edit Price";
        editBtn.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>`;
        editBtn.onclick = () => openEditPriceModal(unit);
        actionsCell.appendChild(editBtn);
    });

    // Fill empty rows to keep consistent height
    const remaining = ROWS_PER_PAGE - pageData.length;
    for (let i = 0; i < remaining; i++) {
        const tr = document.createElement('tr');
        tr.innerHTML = `<td colspan="7">&nbsp;</td>`;
        tableBody.appendChild(tr);
    }
}

function renderPagination() {
    const totalPages = Math.ceil(allUnits.length / ROWS_PER_PAGE);
    const pag = document.getElementById('pagination');
    if (!pag) return;
    pag.innerHTML = '';

    if (totalPages <= 1) return;

    // Previous arrow
    const prev = document.createElement('button');
    prev.className = 'page-btn prev';
    prev.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" width="16" height="16"><polyline points="15 18 9 12 15 6"/></svg>`;
    prev.onclick = () => {
        if (currentPage > 1) {
            currentPage--;
            renderPriceTable();
            renderPagination();
        }
    };
    pag.appendChild(prev);

    for (let i = 1; i <= totalPages; i++) {
        const btn = document.createElement('button');
        btn.className = 'page-btn' + (i === currentPage ? ' active' : '');
        btn.textContent = i;
        btn.onclick = () => {
            currentPage = i;
            renderPriceTable();
            renderPagination();
        };
        pag.appendChild(btn);
    }

    // Next arrow
    const next = document.createElement('button');
    next.className = 'page-btn next';
    next.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" width="16" height="16"><polyline points="9 18 15 12 9 6"/></svg>`;
    next.onclick = () => {
        if (currentPage < totalPages) {
            currentPage++;
            renderPriceTable();
            renderPagination();
        }
    };
    pag.appendChild(next);
}

// --- MODAL LOGIC ---

function openEditPriceModal(unit) {
    const modal = document.getElementById('editPriceModal');
    if (!modal) return;

    // Populate hidden fields for identification
    document.getElementById('editTowerId').value = unit.tower_id || '1';
    document.getElementById('editUnitNumber').value = unit.unit_number;
    document.getElementById('editUnitFloor').value = unit.floor;

    // Populate visible fields
    document.getElementById('displayUnitNumber').textContent = `Unit ${unit.unit_number} (Floor ${unit.floor})`;
    const statusSelect = document.getElementById('editUnitStatus');
    // Ensure the status from DB matches an option value, case-insensitively
    statusSelect.value = (unit.status || '').toLowerCase();

    document.getElementById('editMonthlyRent').value = unit.monthly_rent || '';

    const dateInput = document.getElementById('editRentEffectiveDate');
    if (unit.rent_effective_date) {
        const d = new Date(unit.rent_effective_date);
        const yyyy = d.getFullYear();
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        const dd = String(d.getDate()).padStart(2, '0');
        dateInput.value = `${yyyy}-${mm}-${dd}`;
    } else {
        dateInput.value = '';
    }

    modal.classList.add('active');
}

function closeEditPriceModal() {
    const modal = document.getElementById('editPriceModal');
    if (modal) modal.classList.remove('active');
}