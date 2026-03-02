let allTenants = [];
const ROWS_PER_PAGE = 7;
let currentPage = 1;

async function fetcht1Tenants() {
    try {
        const response = await fetch('http://localhost:3000/api/tenants/by-tower/2');
        const data = await response.json();
        console.log('Tower 1 Tenants:', data);
        allTenants = Array.isArray(data) ? data : [];
        renderTable();
        renderPagination();
    } catch (error) {
        console.error('Error fetching tenants:', error);
    }
}

function renderTable() {
    const tableBody = document.getElementById('tableBody');
    if (!tableBody) return;
    tableBody.innerHTML = '';

    const start = (currentPage - 1) * ROWS_PER_PAGE;
    const pageData = allTenants.slice(start, start + ROWS_PER_PAGE);

    pageData.forEach(tenant => {
        const row = tableBody.insertRow();
        row.insertCell(0).textContent = tenant.unit_number;
        row.insertCell(1).textContent = tenant.floor;
        row.insertCell(2).textContent = `${tenant.first_name} ${tenant.last_name}`;

        const actionsCell = row.insertCell(3);
        const container = document.createElement('div');
        container.style.cssText = "display: flex; gap: 10px;";

        // View Button
        const viewBtn = document.createElement('button');
        viewBtn.style.cssText = "background: none; border: none; cursor: pointer; color: #5A5A5A;";
        viewBtn.title = "View";
        viewBtn.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>`;
        viewBtn.onclick = () => openModal(tenant);

        // Message Button
        const messagebtn = document.createElement('button');
        messagebtn.style.cssText = "background: none; border: none; cursor: pointer; color: #C49452;";
        messagebtn.title = "Message";
        messagebtn.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
</svg>`;

        container.appendChild(viewBtn);
        container.appendChild(messagebtn);
        actionsCell.appendChild(container);
    });

    // Fill empty rows to keep consistent height
    const remaining = ROWS_PER_PAGE - pageData.length;
    for (let i = 0; i < remaining; i++) {
        const tr = document.createElement('tr');
        tr.innerHTML = `<td>&nbsp;</td><td></td><td></td><td></td>`;
        tableBody.appendChild(tr);
    }
}

function renderPagination() {
    const totalPages = Math.ceil(allTenants.length / ROWS_PER_PAGE);
    const pag = document.getElementById('pagination');
    if (!pag) return;
    pag.innerHTML = '';

    for (let i = 1; i <= totalPages; i++) {
        const btn = document.createElement('button');
        btn.className = 'page-btn' + (i === currentPage ? ' active' : '');
        btn.textContent = i;
        btn.onclick = () => {
            currentPage = i;
            renderTable();
            renderPagination();
        };
        pag.appendChild(btn);
    }

    // Next arrow
    const next = document.createElement('button');
    next.className = 'page-btn next';
    next.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>`;
    next.onclick = () => {
        if (currentPage < totalPages) {
            currentPage++;
            renderTable();
            renderPagination();
        }
    };
    pag.appendChild(next);
}

function openModal(tenant) {
    const modal = document.getElementById('viewModal');
    const content = document.getElementById('modalContent');
    if (modal && content) {
        content.innerHTML = `
            <div class="info-row"><span class="info-label">Full Name</span><span class="info-value">${tenant.first_name} ${tenant.last_name}</span></div>
            <div class="info-row"><span class="info-label">Email</span><span class="info-value">${tenant.gmail_address}</span></div>
            <div class="info-row"><span class="info-label">Phone</span><span class="info-value">${tenant.phone_number}</span></div>
            <div class="info-row"><span class="info-label">Unit</span><span class="info-value">${tenant.unit_number} (Floor ${tenant.floor})</span></div>
            <div class="info-row"><span class="info-label">Move-in Date</span><span class="info-value">${new Date(tenant.move_in_date).toLocaleDateString()}</span></div>
            <div class="info-row"><span class="info-label">Status</span><span class="info-value" style="text-transform: capitalize; color: ${tenant.tenant_status === 'active' ? '#4CAF50' : '#F44336'}">${tenant.tenant_status}</span></div>
        `;
        modal.classList.add('active');
    }
}

function closeModal() {
    const modal = document.getElementById('viewModal');
    if (modal) modal.classList.remove('active');
}

// Close modal when clicking outside
document.addEventListener('click', (e) => {
    const modal = document.getElementById('viewModal');
    if (e.target === modal) closeModal();
});

// Ensure functions are globally accessible for HTML onclick attributes
window.openModal = openModal;
window.closeModal = closeModal;

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', fetcht1Tenants);
} else {
    fetcht1Tenants();
}