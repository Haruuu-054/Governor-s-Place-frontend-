const base = 'http://localhost:3000/api/units/count';

async function fetchAvailable() {
  const data = await fetch(`${base}/available`).then(r => r.json());
  console.log('Available Units:', data);
  document.getElementById('available-units').textContent = data[0]?.total_available_units;
}

async function fetchUnavailable() {
  const data = await fetch(`${base}/unavailable`).then(r => r.json());
  console.log('Unavailable Units:', data);
  document.getElementById('occupied-units').textContent = data[0]?.total_occupied_units;
}

async function fetchmaintenance() {
  const data = await fetch('http://localhost:3000/api/units/count/maintenance').then(r => r.json());
    console.log('Maintenance Units:', data);
  const total = data?.[0]?.total_maintenance_units ?? data?.[0]?.total_under_maintenance ?? 0;
  document.getElementById('under-maintenance').textContent = String(total);
}

async function fetchUnpaidTenants() {
  const data = await fetch('http://localhost:3000/api/tenants/unpaid/count').then(r => r.json());
  console.log('Unpaid Tenants:', data);
  document.getElementById('unpaid-tenants').textContent = data[0]?.total_unpaid_tenants;
}

fetchAvailable();
fetchUnavailable();
fetchUnpaidTenants();
fetchmaintenance();
