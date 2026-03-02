// Billing/Masterlist data fetch and render

const API_URL = 'http://localhost:3000/api/bills/detailedbill';

async function fetchAllTenantsData() {
  const container = document.getElementById('masterlist-body');
  if (!container) {
    console.warn('Element #masterlist-body not found in DOM.');
    return;
  }

  try {
    const res = await fetch(API_URL, {
      headers: { Accept: 'application/json' },
    });

    if (!res.ok) {
      let body = '';
      try {
        body = await res.text();
      } catch (_) {}
      throw new Error(`HTTP ${res.status} ${res.statusText}${body ? ` - ${body}` : ''}`);
    }

    const data = await res.json();
    console.log('All Tenants Data:', data);

    container.innerHTML = '';

    const list = Array.isArray(data) ? data : (Array.isArray(data?.data) ? data.data : []);

    if (!Array.isArray(list)) {
      console.error('Unexpected response format. Expected an array or { data: [...] }.', data);
      const row = document.createElement('tr');
      row.innerHTML = `<td colspan="6" style="text-align:center; color:#b00;">Unexpected response format</td>`;
      container.appendChild(row);
      return;
    }

    if (list.length === 0) {
      const row = document.createElement('tr');
      row.innerHTML = `<td colspan="6" style="text-align:center;">No data found</td>`;
      container.appendChild(row);
      return;
    }

    // Group by tower_name
    const groups = new Map();
    list.forEach((bill) => {
      const key = bill?.tower_name ?? 'Unknown Tower';
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(bill);
    });

    const parseFloor = (bill) => {
      // Prefer explicit fields, fallback to parsing from unit_number
      const raw = bill?.floor_level ?? bill?.floor ?? bill?.level;
      let n = Number.parseInt(raw, 10);
      if (!Number.isFinite(n)) {
        const unit = String(bill?.unit_number ?? '').trim();
        const m = unit.match(/\d{1,3}/); // first 1-3 digit sequence
        n = m ? Number.parseInt(m[0], 10) : Number.MAX_SAFE_INTEGER;
      }
      return n;
    };

    // Sort towers alphabetically for deterministic rendering
    const sortedTowers = Array.from(groups.keys()).sort((a, b) => String(a).localeCompare(String(b)));

    sortedTowers.forEach((tower) => {
      const bills = groups.get(tower);
      bills.sort((a, b) => {
        const fa = parseFloor(a);
        const fb = parseFloor(b);
        if (fa !== fb) return fa - fb;
        // tie-breakers
        const ua = String(a?.unit_number ?? '');
        const ub = String(b?.unit_number ?? '');
        return ua.localeCompare(ub, undefined, { numeric: true, sensitivity: 'base' });
      });

      // Insert a header row for the tower
      const header = document.createElement('tr');
      header.innerHTML = `<td colspan="6" style="font-weight:600; background:#f5f5f5;">${tower}</td>`;
      container.appendChild(header);

      bills.forEach((bill) => {
        const row = document.createElement('tr');
        const status = bill?.bill_status || 'Pending';
        const statusClass = typeof status === 'string' && status.toLowerCase() === 'paid' ? 'status-active' : 'status-inactive';
        row.innerHTML = `
          <td>${bill?.tenant_name ?? 'N/A'}</td>
          <td>${bill?.tower_name ?? 'N/A'}</td>
          <td>${bill?.unit_number ?? 'N/A'}</td>
          <td>${bill?.total_amount ?? 0}</td>
          <td><span class="status-badge ${statusClass}">${status}</span></td>
          <td>
            <div style="display: flex; gap: 10px;">
              <button class="view-bill-btn" title="View Breakdown" style="background: none; border: none; cursor: pointer; color: #5A5A5A;">
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
              </button>
              <button class="add-charge-btn" title="Add Charge" style="background: none; border: none; cursor: pointer; color: #C49452;">
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
              </button>
            </div>
          </td>
        `;
        
        const viewBtn = row.querySelector('.view-bill-btn');
        if(viewBtn) viewBtn.addEventListener('click', () => openViewBillModal(bill));
        
        const addBtn = row.querySelector('.add-charge-btn');
        if(addBtn) addBtn.addEventListener('click', () => openAddChargeModal(bill));

        container.appendChild(row);
      });
    });
  } catch (err) {
    console.error('Failed to fetch tenants data:', err);
    const container = document.getElementById('masterlist-body');
    if (container) {
      const row = document.createElement('tr');
      row.innerHTML = `<td colspan="6" style="text-align:center; color:#b00;">Failed to load data</td>`;
      container.appendChild(row);
    }
  }
}

function initMasterlist() {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', fetchAllTenantsData);
  } else {
    fetchAllTenantsData();
  }
}

initMasterlist();

async function fetchFixedFees() {
    const container = document.getElementById('fixed-fees');
    if (!container) {
        console.warn('Element #fixed-fees not found in DOM.');
        return;
    }

    try {
        const response = await fetch('http://localhost:3000/api/fixed-fees/all');
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        const fees = await response.json();

        container.innerHTML = '';

        if (Array.isArray(fees) && fees.length > 0) {
            fees.forEach((fee, index) => {
                const feeRow = document.createElement('div');
                feeRow.className = 'fee-row';
                const formattedAmount = parseFloat(fee.amount).toLocaleString('en-US', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                });

                feeRow.innerHTML = `
          <div class="fee-plus-icon">${index + 1}</div>
          <span class="fee-name">${fee.fee_name}</span>
          <span class="fee-amount">₱${formattedAmount}</span>
          <div class="fee-actions">
            <button class="fee-action-btn edit-fee-btn" title="Edit"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg></button>
            <button class="fee-action-btn delete-fee-btn" title="Delete"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg></button>
          </div>
        `;
                const editBtn = feeRow.querySelector('.edit-fee-btn');
                if (editBtn) {
                    editBtn.addEventListener('click', () => openEditFeeModal(fee));
                }
                const deleteBtn = feeRow.querySelector('.delete-fee-btn');
                if (deleteBtn) {
                    deleteBtn.addEventListener('click', () => openDeleteFeeModal(fee));
                }
                container.appendChild(feeRow);
            });
        } else {
            container.innerHTML = '<div class="fee-row"><span class="fee-name placeholder">No fixed fees found.</span></div>';
        }
    } catch (error) {
        console.error('Error fetching fixed fees:', error);
        if (container) {
            container.innerHTML = '<div class="fee-row"><span class="fee-name placeholder" style="color:#b00;">Failed to load fees.</span></div>';
        }
    }
}

function openDeleteFeeModal(fee) {
    const modal = document.getElementById('deleteFeeModal');
    if (!modal) return;
    document.getElementById('confirmDeleteBtn').dataset.feeId = fee.fee_id;
    modal.classList.add('active');
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', fetchFixedFees);
} else {
    fetchFixedFees();
}

function openEditFeeModal(fee) {
    const modal = document.getElementById('editFeeModal');
    if (!modal) return;

    document.getElementById('editFeeId').value = fee.fee_id;
    document.getElementById('editFeeName').value = fee.fee_name;
    document.getElementById('editFeeAmount').value = fee.amount;
    
    const appliesToSelect = document.getElementById('editAppliesTo');
    appliesToSelect.value = fee.applies_to || 'all';
    
    toggleEditFields();

    document.getElementById('editTowerId').value = fee.tower_id || '';
    document.getElementById('editUnitId').value = fee.unit_id || '';
    document.getElementById('editIsActive').value = fee.is_active ? '1' : '0';

    modal.classList.add('active');
}

function closeEditFeeModal() {
    const modal = document.getElementById('editFeeModal');
    if (modal) modal.classList.remove('active');
}

function closeDeleteFeeModal() {
    const modal = document.getElementById('deleteFeeModal');
    if (modal) modal.classList.remove('active');
}

function openAddFeeModal() {
    const modal = document.getElementById('addFeeModal');
    if (!modal) return;
    document.getElementById('addFeeForm').reset();
    toggleAddFields();
    modal.classList.add('active');
}

function closeAddFeeModal() {
    const modal = document.getElementById('addFeeModal');
    if (modal) modal.classList.remove('active');
}

function toggleAddFields() {
    const appliesTo = document.getElementById('addAppliesTo').value;
    const towerGroup = document.getElementById('addTowerGroup');
    const unitGroup = document.getElementById('addUnitGroup');
    const towerInput = document.getElementById('addTowerId');
    const unitInput = document.getElementById('addUnitId');

    if (appliesTo === 'tower') {
        towerGroup.style.display = 'block';
        unitGroup.style.display = 'none';
        if (unitInput) unitInput.value = '';
    } else if (appliesTo === 'unit') {
        towerGroup.style.display = 'none';
        unitGroup.style.display = 'block';
        if (towerInput) towerInput.value = '';
    } else {
        towerGroup.style.display = 'none';
        unitGroup.style.display = 'none';
        if (towerInput) towerInput.value = '';
        if (unitInput) unitInput.value = '';
    }
}

function toggleEditFields() {
    const appliesTo = document.getElementById('editAppliesTo').value;
    const towerGroup = document.getElementById('editTowerGroup');
    const unitGroup = document.getElementById('editUnitGroup');

    if (appliesTo === 'tower') {
        towerGroup.style.display = 'block';
        unitGroup.style.display = 'none';
    } else if (appliesTo === 'unit') {
        towerGroup.style.display = 'none';
        unitGroup.style.display = 'block';
    } else {
        towerGroup.style.display = 'none';
        unitGroup.style.display = 'none';
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const appliesToSelect = document.getElementById('editAppliesTo');
    if(appliesToSelect) {
        appliesToSelect.addEventListener('change', toggleEditFields);
    }

    const editForm = document.getElementById('editFeeForm');
    if(editForm) {
        editForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const feeId = document.getElementById('editFeeId').value;
            const updatedFee = {
                fee_name: document.getElementById('editFeeName').value,
                amount: document.getElementById('editFeeAmount').value,
                applies_to: document.getElementById('editAppliesTo').value,
                tower_id: document.getElementById('editTowerId').value || null,
                unit_id: document.getElementById('editUnitId').value || null,
                is_active: document.getElementById('editIsActive').value === '1'
            };

            try {
                const response = await fetch(`http://localhost:3000/api/fixed-fees/update/${feeId}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(updatedFee)
                });

                if (response.ok) {
                    closeEditFeeModal();
                    fetchFixedFees();
                } else {
                    alert('Failed to update fee');
                }
            } catch (error) {
                console.error('Error updating fee:', error);
                alert('Error updating fee');
            }
        });
    }

    const addFeePlaceholder = document.getElementById('add-fee-placeholder');
    if (addFeePlaceholder) {
        addFeePlaceholder.addEventListener('click', openAddFeeModal);
    }

    const addAppliesToSelect = document.getElementById('addAppliesTo');
    if (addAppliesToSelect) {
        addAppliesToSelect.addEventListener('change', toggleAddFields);
    }

    const addFeeForm = document.getElementById('addFeeForm');
    if (addFeeForm) {
        addFeeForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const newFee = {
                fee_name: document.getElementById('addFeeName').value,
                amount: document.getElementById('addFeeAmount').value,
                applies_to: document.getElementById('addAppliesTo').value,
                tower_id: document.getElementById('addTowerId').value || null,
                unit_id: document.getElementById('addUnitId').value || null,
                is_active: document.getElementById('addIsActive').value === '1'
            };

            try {
                const response = await fetch(`http://localhost:3000/api/fixed-fees`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(newFee)
                });

                if (response.ok) {
                    closeAddFeeModal();
                    fetchFixedFees();
                } else {
                    alert('Failed to add fee');
                }
            } catch (error) {
                console.error('Error adding fee:', error);
                alert('Error adding fee');
            }
        });
    }

    const confirmDeleteBtn = document.getElementById('confirmDeleteBtn');
    if (confirmDeleteBtn) {
        confirmDeleteBtn.addEventListener('click', async () => {
            const feeId = confirmDeleteBtn.dataset.feeId;
            if (!feeId) return;

            try {
                const response = await fetch(`http://localhost:3000/api/fixed-fees/${feeId}`, {
                    method: 'DELETE',
                });

                if (response.ok) {
                    closeDeleteFeeModal();
                    fetchFixedFees(); // Refresh the list
                } else {
                    alert('Failed to delete fee');
                }
            } catch (error) {
                console.error('Error deleting fee:', error);
                alert('Error deleting fee');
            }
        });
    }
});

// ─── FIXED FEES HELPER FOR ADD CHARGE MODAL ────────────────────────────────
const FIXED_FEES_ENDPOINT = 'http://localhost:3000/api/fixed-fees/all';
let fixedFeesCache = null;

async function getFixedFeesCached() {
    try {
        if (Array.isArray(fixedFeesCache)) return fixedFeesCache;
        const res = await fetch(FIXED_FEES_ENDPOINT, { headers: { Accept: 'application/json' } });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        // Normalize to array
        const fees = Array.isArray(data) ? data : (Array.isArray(data?.data) ? data.data : []);
        fixedFeesCache = fees;
        return fees;
    } catch (e) {
        console.error('Failed to load fixed fees for Add Charge modal:', e);
        fixedFeesCache = [];
        return [];
    }
}

function formatCurrency(n) {
    const num = Number.parseFloat(n || 0);
    return `₱${num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function populateChargeTypeSelect(fees) {
    const typeSel = document.getElementById('chargeType');
    if (!typeSel) return;

    const prev = typeSel.value;
    typeSel.innerHTML = '';

    const placeholder = document.createElement('option');
    placeholder.value = '';
    placeholder.textContent = fees.length ? 'Select a charge type' : 'No fixed fees available';
    placeholder.disabled = !fees.length;
    placeholder.selected = true;
    typeSel.appendChild(placeholder);

    fees.forEach(fee => {
        const opt = document.createElement('option');
        opt.value = String(fee.fee_id ?? fee.id ?? '');
        opt.textContent = fee.fee_name ?? fee.name ?? 'Unnamed Fee';
        opt.dataset.amount = String(fee.amount ?? 0);
        opt.dataset.description = String(fee.description ?? fee.fee_name ?? '');
        typeSel.appendChild(opt);
    });

    if (prev) {
        const found = Array.from(typeSel.options).find(o => o.value === prev);
        if (found) typeSel.value = prev;
    }
}

// Build a charges row element
function buildChargeRow(fees, preset = {}) {
    const row = document.createElement('div');
    row.className = 'charge-row';
    Object.assign(row.style, {
        display: 'grid',
        gridTemplateColumns: '1fr 1.4fr 0.8fr 28px',
        gap: '8px',
        alignItems: 'center',
    });

    // ── Shared input/select base styles ──
    const inputBase = {
        padding: '9px 12px',
        border: '1.5px solid #ebebeb',
        borderRadius: '9px',
        fontSize: '14px',
        color: '#111',
        background: '#fff',
        outline: 'none',
        fontFamily: 'inherit',
        width: '100%',
        boxSizing: 'border-box',
        transition: 'border-color 0.15s, box-shadow 0.15s',
    };

    const readonlyStyle = {
        background: '#f8f8f8',
        color: '#555',
        cursor: 'default',
    };

    const focusOn  = (el) => { el.style.borderColor = '#111'; el.style.boxShadow = '0 0 0 3px rgba(0,0,0,0.06)'; };
    const focusOff = (el) => { el.style.borderColor = '#ebebeb'; el.style.boxShadow = 'none'; };

    // ── Type select ──
    const typeSel = document.createElement('select');
    typeSel.className = 'charge-type';
    typeSel.required = true;
    Object.assign(typeSel.style, inputBase);
    typeSel.addEventListener('focus', () => focusOn(typeSel));
    typeSel.addEventListener('blur',  () => focusOff(typeSel));

    const placeholder = document.createElement('option');
    placeholder.value = '';
    placeholder.textContent = fees.length ? 'Select a charge type' : 'No fixed fees available';
    placeholder.disabled = !fees.length;
    placeholder.selected = true;
    typeSel.appendChild(placeholder);

    fees.forEach(fee => {
        const opt = document.createElement('option');
        opt.value = String(fee.fee_id ?? fee.id ?? '');
        opt.textContent = fee.fee_name ?? fee.name ?? 'Unnamed Fee';
        opt.dataset.amount = String(fee.amount ?? 0);
        opt.dataset.description = String(fee.description ?? fee.fee_name ?? '');
        typeSel.appendChild(opt);
    });

    // ── Description input ──
    const desc = document.createElement('input');
    desc.type = 'text';
    desc.className = 'charge-desc';
    desc.placeholder = 'Select a charge type first';
    desc.readOnly = true;
    Object.assign(desc.style, inputBase, readonlyStyle);
    desc.addEventListener('focus', () => focusOn(desc));
    desc.addEventListener('blur',  () => focusOff(desc));

    // ── Amount input ──
    const amt = document.createElement('input');
    amt.type = 'number';
    amt.className = 'charge-amt';
    amt.step = '0.01';
    amt.placeholder = '—';
    amt.readOnly = true;
    Object.assign(amt.style, inputBase, readonlyStyle);
    amt.addEventListener('focus', () => focusOn(amt));
    amt.addEventListener('blur',  () => focusOff(amt));

    // ── Remove button ──
    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>`;
    removeBtn.className = 'remove-charge-btn';
    removeBtn.title = 'Remove Charge';
    Object.assign(removeBtn.style, {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: '28px',
        height: '28px',
        border: 'none',
        background: '#f2f2f2',
        borderRadius: '7px',
        cursor: 'pointer',
        color: '#888',
        flexShrink: '0',
        padding: '0',
    });
    removeBtn.addEventListener('mouseenter', () => { removeBtn.style.background = '#ffe5e5'; removeBtn.style.color = '#d00'; });
    removeBtn.addEventListener('mouseleave', () => { removeBtn.style.background = '#f2f2f2'; removeBtn.style.color = '#888'; });

    // ── Interactions ──
    typeSel.addEventListener('change', () => {
        const opt = typeSel.options[typeSel.selectedIndex];
        const amount = opt?.dataset?.amount ?? '';
        const description = opt?.dataset?.description ?? '';
        if (!typeSel.value) {
            desc.value = '';
            desc.placeholder = 'Select a charge type first';
            desc.readOnly = true;
            Object.assign(desc.style, readonlyStyle);
            amt.value = '';
            amt.placeholder = '—';
            amt.readOnly = true;
            Object.assign(amt.style, readonlyStyle);
        } else {
            desc.value = description;
            desc.readOnly = false;
            desc.style.background = '#fff';
            desc.style.color = '#111';
            desc.style.cursor = 'text';
            amt.value = Number.parseFloat(amount || 0);
            amt.readOnly = false;
            amt.style.background = '#fff';
            amt.style.color = '#111';
            amt.style.cursor = 'text';
        }
    });

    removeBtn.addEventListener('click', () => row.remove());

    // ── Apply presets ──
    if (preset.type) {
        const found = Array.from(typeSel.options).find(o => o.value === String(preset.type));
        if (found) {
            typeSel.value = String(preset.type);
            typeSel.dispatchEvent(new Event('change'));
        }
    }
    if (preset.description) desc.value = preset.description;
    if (typeof preset.amount !== 'undefined') {
        amt.value = preset.amount;
        amt.readOnly = false;
        amt.style.background = '#fff';
        amt.style.color = '#111';
        amt.style.cursor = 'text';
    }

    row.appendChild(typeSel);
    row.appendChild(desc);
    row.appendChild(amt);
    row.appendChild(removeBtn);
    return row;
}

function readAllChargeRows() {
    const list = document.getElementById('chargesList');
    if (!list) return [];
    const rows = Array.from(list.querySelectorAll('.charge-row'));
    return rows.map(row => {
        const typeSel = row.querySelector('.charge-type');
        const desc = row.querySelector('.charge-desc');
        const amt = row.querySelector('.charge-amt');
        return {
            fee_id: typeSel?.value || '',
            description: desc?.value || '',
            amount: parseFloat(amt?.value || '0') || 0
        };
    }).filter(item => item.fee_id);
}

function updateChargeFieldsFromSelection() {
    const typeSel = document.getElementById('chargeType');
    const descInput = document.getElementById('chargeDescription');
    const amtInput = document.getElementById('chargeAmount');
    if (!typeSel || !descInput || !amtInput) return;

    const opt = typeSel.options[typeSel.selectedIndex];
    const amount = opt?.dataset?.amount ?? '';
    const desc = opt?.dataset?.description ?? '';

    if (!typeSel.value) {
        descInput.value = '';
        descInput.placeholder = 'Select a charge type first';
        descInput.readOnly = true;
        amtInput.value = '';
        amtInput.placeholder = '';
        amtInput.readOnly = true;
        return;
    }

    descInput.value = desc;
    descInput.readOnly = false; // allow editing description if needed
    amtInput.value = Number.parseFloat(amount || 0);
    amtInput.readOnly = false; // allow editing amount if needed
}

// ─── WATER BILLING HELPERS ───────────────────────────────────────────────
function recalcWater() {
    const prevEl = document.getElementById('waterPreviousReading');
    const currEl = document.getElementById('waterCurrentReading');
    const consEl = document.getElementById('waterConsumption');
    const rateEl = document.getElementById('waterRatePerUnit');
    const totalEl = document.getElementById('waterTotalCharge');

    if (!prevEl || !currEl || !consEl || !rateEl || !totalEl) return;

    const prev = parseFloat(prevEl.value || '0');
    const curr = parseFloat(currEl.value || '0');
    let consumption = curr - prev;
    if (!isFinite(consumption) || consumption < 0) consumption = 0;

    consEl.value = consumption.toFixed(2);

    const rate = parseFloat(rateEl.value || '0');
    let total = consumption * (isFinite(rate) ? rate : 0);
    if (!isFinite(total) || total < 0) total = 0;

    totalEl.value = total.toFixed(2);
}

// ─── MODAL LOGIC FOR MASTERLIST ─────────────────────────────────────────────

async function openAddChargeModal(bill) {
    const modal = document.getElementById('addChargeModal');
    if (!modal) return;

    // Bind tenant context
    const tenantIdEl = document.getElementById('chargeTenantId');
    const tenantNameEl = document.getElementById('chargeTenantName');
    const unitIdEl = document.getElementById('chargeUnitId');
    if (tenantIdEl) tenantIdEl.value = bill.tenant_id || '';
    if (tenantNameEl) tenantNameEl.value = bill.tenant_name || 'Unknown';
    if (unitIdEl) unitIdEl.value = bill.unit_id || bill.unitId || bill.unit || '';

    // Prepare water fields
    const readingDateEl = document.getElementById('waterReadingDate');
    const prevEl = document.getElementById('waterPreviousReading');
    const currEl = document.getElementById('waterCurrentReading');
    const consEl = document.getElementById('waterConsumption');
    const rateEl = document.getElementById('waterRatePerUnit');
    const totalEl = document.getElementById('waterTotalCharge');

    if (readingDateEl) {
        const today = new Date();
        const yyyy = today.getFullYear();
        const mm = String(today.getMonth() + 1).padStart(2, '0');
        const dd = String(today.getDate()).padStart(2, '0');
        readingDateEl.value = `${yyyy}-${mm}-${dd}`;
    }
    if (prevEl) prevEl.value = '';
    if (currEl) currEl.value = '';
    if (consEl) consEl.value = '';
    if (rateEl) rateEl.value = '';
    if (totalEl) totalEl.value = '';

    // Attach recalculation listeners once
    const inputs = [prevEl, currEl, rateEl];
    inputs.forEach((el) => {
        if (el) {
            el.oninput = recalcWater;
            el.onchange = recalcWater;
        }
    });

    // Load fees and build the charges list UI
    const fees = await getFixedFeesCached();

    // Initialize the hidden single-charge selects for compatibility (not used directly by user now)
    populateChargeTypeSelect(fees);

    // Build dynamic list
    const list = document.getElementById('chargesList');
    const addBtn = document.getElementById('addChargeRowBtn');
    if (list) list.innerHTML = '';

    // Add at least one row by default
    if (list) list.appendChild(buildChargeRow(fees));

    if (addBtn) {
        addBtn.onclick = () => {
            if (list) list.appendChild(buildChargeRow(fees));
        };
    }

    modal.classList.add('active');
}

function closeAddChargeModal() {
    const modal = document.getElementById('addChargeModal');
    if (modal) modal.classList.remove('active');
    document.getElementById('addChargeForm')?.reset();
}

function openViewBillModal(bill) {
    const modal = document.getElementById('viewBillModal');
    if (!modal) return;

    document.getElementById('viewBillTenant').textContent = bill.tenant_name || 'N/A';
    document.getElementById('viewBillUnit').textContent = `${bill.tower_name || ''} - ${bill.unit_number || ''}`;
    document.getElementById('viewBillTotal').textContent = `₱${parseFloat(bill.total_amount || 0).toLocaleString('en-US', {minimumFractionDigits: 2})}`;

    const container = document.getElementById('billItemsContainer');
    container.innerHTML = '';

    // Construct items from available fields (simulating itemized list)
    const items = [];
    if (parseFloat(bill.association_dues) > 0) items.push({ name: 'Association Dues', amount: bill.association_dues });
    if (parseFloat(bill.parking_fee) > 0) items.push({ name: 'Parking Fee', amount: bill.parking_fee });
    // Add other fields if they exist in bill object

    if (items.length === 0) {
        container.innerHTML = '<div style="text-align:center; color:#888; padding:10px; font-size:13px;">No itemized details available</div>';
    } else {
        items.forEach(item => {
            const row = document.createElement('div');
            row.className = 'bill-item-row';
            row.innerHTML = `
                <span class="bill-item-name">${item.name}</span>
                <span class="bill-item-amount">₱${parseFloat(item.amount).toLocaleString('en-US', {minimumFractionDigits: 2})}</span>
            `;
            container.appendChild(row);
        });
    }

    modal.classList.add('active');
}

function closeViewBillModal() {
    const modal = document.getElementById('viewBillModal');
    if (modal) modal.classList.remove('active');
}

// Event listener for Add Charge form
document.addEventListener('DOMContentLoaded', () => {
    const addChargeForm = document.getElementById('addChargeForm');
    if (addChargeForm) {
        addChargeForm.addEventListener('submit', (e) => {
            e.preventDefault();

            // Collect multiple charges
            const chargeItems = readAllChargeRows();

            // Collect water reading if provided
            const payloadWater = (() => {
                const unit_id = document.getElementById('chargeUnitId')?.value || '';
                const reading_date = document.getElementById('waterReadingDate')?.value || '';
                const previous_reading = parseFloat(document.getElementById('waterPreviousReading')?.value || '');
                const current_reading = parseFloat(document.getElementById('waterCurrentReading')?.value || '');
                const consumption = parseFloat(document.getElementById('waterConsumption')?.value || '');
                const rate_per_unit = parseFloat(document.getElementById('waterRatePerUnit')?.value || '');
                const total_charge = parseFloat(document.getElementById('waterTotalCharge')?.value || '');
                // Only include if at least one of the core fields is present
                if (!reading_date && isNaN(previous_reading) && isNaN(current_reading) && isNaN(rate_per_unit)) {
                    return null;
                }
                return { unit_id, reading_date, previous_reading, current_reading, consumption, rate_per_unit, total_charge };
            })();

            // For now, still simulate submit; here we could POST both chargeItems and payloadWater
            console.log('Submitting charges:', chargeItems);
            if (payloadWater) console.log('Submitting water reading:', payloadWater);

            alert('Charge(s) added successfully (Simulation)');
            closeAddChargeModal();
        });
    }
});

// ─── CALENDAR MODAL LOGIC ──────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
    const setCalendarBtn = document.querySelector('.set-calendar-btn');
    const calendarModal = document.getElementById('calendarModal');
    const closeCalendarBtn = document.getElementById('closeCalendarModalBtn');
    const cancelCalendarBtn = document.getElementById('cancelCalendarBtn');
    const saveDateBtn = document.getElementById('saveDateBtn');
    const prevMonthBtn = document.getElementById('prevMonthBtn');
    const nextMonthBtn = document.getElementById('nextMonthBtn');
    const monthYearDisplay = document.getElementById('calendarMonthYear');
    const calendarGrid = document.getElementById('calendarGrid');

    if (!setCalendarBtn || !calendarModal) return;

    let currentDate = new Date();
    let selectedDate = null;

    const openModal = () => {
        calendarModal.classList.add('active');
        renderCalendar(currentDate);
    };

    const closeModal = () => {
        calendarModal.classList.remove('active');
    };

    setCalendarBtn.addEventListener('click', openModal);
    if(closeCalendarBtn) closeCalendarBtn.addEventListener('click', closeModal);
    if(cancelCalendarBtn) cancelCalendarBtn.addEventListener('click', closeModal);

    if(prevMonthBtn) prevMonthBtn.addEventListener('click', () => {
        currentDate.setMonth(currentDate.getMonth() - 1);
        renderCalendar(currentDate);
    });

    if(nextMonthBtn) nextMonthBtn.addEventListener('click', () => {
        currentDate.setMonth(currentDate.getMonth() + 1);
        renderCalendar(currentDate);
    });

    if(saveDateBtn) saveDateBtn.addEventListener('click', () => {
        if (selectedDate) {
            const formattedDate = selectedDate.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
            // Here you would typically send this date to your backend
            alert(`Billing due date set to: ${formattedDate}`);
            closeModal();
        } else {
            alert('Please select a date.');
        }
    });

    function renderCalendar(date) {
        if (!calendarGrid || !monthYearDisplay) return;
        calendarGrid.innerHTML = '';

        const year = date.getFullYear();
        const month = date.getMonth();

        monthYearDisplay.textContent = date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

        // Headers
        const days = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
        days.forEach(day => {
            const el = document.createElement('div');
            el.className = 'calendar-day-header';
            el.textContent = day;
            calendarGrid.appendChild(el);
        });

        const firstDay = new Date(year, month, 1).getDay();
        const daysInMonth = new Date(year, month + 1, 0).getDate();

        // Empty slots
        for (let i = 0; i < firstDay; i++) {
            const el = document.createElement('div');
            el.className = 'calendar-day empty';
            calendarGrid.appendChild(el);
        }

        // Days
        const today = new Date();
        for (let i = 1; i <= daysInMonth; i++) {
            const el = document.createElement('div');
            el.className = 'calendar-day';
            el.textContent = i;

            const thisDate = new Date(year, month, i);
            
            if (thisDate.toDateString() === today.toDateString()) el.classList.add('today');
            if (selectedDate && thisDate.toDateString() === selectedDate.toDateString()) el.classList.add('selected');

            el.addEventListener('click', () => {
                selectedDate = thisDate;
                renderCalendar(currentDate);
            });

            calendarGrid.appendChild(el);
        }
    }
});