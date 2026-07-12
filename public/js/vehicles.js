/**
 * vehicles.js
 * Full vehicle roster: list + filter + add/edit via modal.
 * Talks to GET/POST /api/vehicles and PUT /api/vehicles/:id.
 * Falls back to demo data if the API isn't reachable yet.
 */

const VEHICLE_STATUS_PILL = {
  'Available': 'green',
  'On Trip':   'blue',
  'In Shop':   'amber',
  'Retired':   'gray',
};

const DEMO_VEHICLES = [
  { id: 1, registration_number: 'GJ05 AB 3311', name: 'Highway Runner 1', type: 'Truck', max_load_capacity: 8000, odometer: 88210, acquisition_cost: 2400000, status: 'On Trip' },
  { id: 2, registration_number: 'GJ05 AB 4021', name: 'City Hauler 2',    type: 'Van',   max_load_capacity: 1500, odometer: 41200, acquisition_cost: 950000,  status: 'Available' },
  { id: 3, registration_number: 'GJ05 AB 1187', name: 'Highway Runner 2', type: 'Truck', max_load_capacity: 8000, odometer: 132900, acquisition_cost: 2400000, status: 'In Shop' },
  { id: 4, registration_number: 'GJ05 AB 9902', name: 'City Hauler 3',    type: 'Pickup', max_load_capacity: 900,  odometer: 22750, acquisition_cost: 680000,  status: 'Available' },
  { id: 5, registration_number: 'GJ05 AB 6650', name: 'Long Hauler 1',    type: 'Trailer', max_load_capacity: 15000, odometer: 210330, acquisition_cost: 3800000, status: 'Retired' },
];

let vehicles = [];
let usedDemo = false;

function fmtNumber(n) { return Number(n || 0).toLocaleString('en-IN'); }
function fmtCurrency(n) { return n ? '₹' + Number(n).toLocaleString('en-IN') : '—'; }

function showDemoBanner() {
  const banner = document.getElementById('data-banner');
  banner.textContent = 'DEMO DATA — API not reachable, showing placeholder values.';
  banner.classList.add('show');
}

function renderTable() {
  const statusFilter = document.getElementById('filter-status').value;
  const search = document.getElementById('filter-search').value.trim().toLowerCase();

  let rows = vehicles;
  if (statusFilter) rows = rows.filter(v => v.status === statusFilter);
  if (search) rows = rows.filter(v =>
    (v.registration_number || '').toLowerCase().includes(search) ||
    (v.name || '').toLowerCase().includes(search)
  );

  document.getElementById('vehicle-count').textContent = `${rows.length} of ${vehicles.length}`;

  const tbody = document.getElementById('vehicle-table-body');
  if (!rows.length) {
    tbody.innerHTML = `<tr class="empty-row"><td colspan="8">No vehicles match this filter.</td></tr>`;
    return;
  }

  tbody.innerHTML = rows.map(v => `
    <tr>
      <td class="primary mono">${v.registration_number}</td>
      <td>${v.name || '—'}</td>
      <td>${v.type || '—'}</td>
      <td class="mono">${fmtNumber(v.max_load_capacity)} kg</td>
      <td class="mono">${fmtNumber(v.odometer)} km</td>
      <td class="mono">${fmtCurrency(v.acquisition_cost)}</td>
      <td><span class="pill ${VEHICLE_STATUS_PILL[v.status] || 'gray'}"><span class="dot"></span>${v.status}</span></td>
      <td class="table-actions">
        <button class="icon-btn" onclick="openEdit(${v.id})">Edit</button>
      </td>
    </tr>
  `).join('');
}

async function loadVehicles() {
  try {
    vehicles = await api.get('/vehicles');
  } catch (_) {
    vehicles = DEMO_VEHICLES;
    usedDemo = true;
    showDemoBanner();
  }
  renderTable();
}

/* ---------- Modal handling ---------- */

const modal = document.getElementById('vehicle-modal');
const form = document.getElementById('vehicle-form');
const formMsg = document.getElementById('form-msg');

function openModal() { modal.classList.add('show'); }
function closeModal() {
  modal.classList.remove('show');
  form.reset();
  formMsg.classList.remove('show');
  document.querySelectorAll('.field-error').forEach(e => e.classList.remove('show'));
}

function openAdd() {
  document.getElementById('modal-title').textContent = 'Add Vehicle';
  document.getElementById('vehicle-id').value = '';
  openModal();
}

window.openEdit = function (id) {
  const v = vehicles.find(x => x.id === id);
  if (!v) return;
  document.getElementById('modal-title').textContent = 'Edit Vehicle';
  document.getElementById('vehicle-id').value = v.id;
  document.getElementById('registration_number').value = v.registration_number || '';
  document.getElementById('name').value = v.name || '';
  document.getElementById('type').value = v.type || 'Truck';
  document.getElementById('max_load_capacity').value = v.max_load_capacity || '';
  document.getElementById('odometer').value = v.odometer || 0;
  document.getElementById('acquisition_cost').value = v.acquisition_cost || '';
  document.getElementById('status').value = v.status || 'Available';
  openModal();
};

document.getElementById('add-vehicle-btn').addEventListener('click', openAdd);
document.getElementById('modal-close').addEventListener('click', closeModal);
document.getElementById('cancel-btn').addEventListener('click', closeModal);
modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  formMsg.classList.remove('show');
  document.querySelectorAll('.field-error').forEach(el => el.classList.remove('show'));

  const registration_number = document.getElementById('registration_number').value.trim();
  const max_load_capacity = document.getElementById('max_load_capacity').value;

  let valid = true;
  if (!registration_number) {
    document.getElementById('err-registration_number').classList.add('show');
    valid = false;
  }
  if (!max_load_capacity || Number(max_load_capacity) <= 0) {
    document.getElementById('err-max_load_capacity').classList.add('show');
    valid = false;
  }
  if (!valid) return;

  const payload = {
    registration_number,
    name: document.getElementById('name').value.trim(),
    type: document.getElementById('type').value,
    max_load_capacity: Number(max_load_capacity),
    odometer: Number(document.getElementById('odometer').value || 0),
    acquisition_cost: Number(document.getElementById('acquisition_cost').value || 0),
    status: document.getElementById('status').value,
  };

  const id = document.getElementById('vehicle-id').value;
  const saveBtn = document.getElementById('save-btn');
  saveBtn.disabled = true;
  saveBtn.textContent = 'Saving…';

  try {
    if (id) {
      await api.put(`/vehicles/${id}`, payload);
    } else {
      await api.post('/vehicles', payload);
    }
    formMsg.textContent = 'Vehicle saved.';
    formMsg.classList.add('show', 'success');
    await loadVehicles();
    setTimeout(closeModal, 600);
  } catch (err) {
    formMsg.textContent = err.message || 'Could not save vehicle. Is the registration number unique?';
    formMsg.classList.add('show', 'error');
  } finally {
    saveBtn.disabled = false;
    saveBtn.textContent = 'Save Vehicle';
  }
});

document.getElementById('filter-status').addEventListener('change', renderTable);
document.getElementById('filter-search').addEventListener('input', renderTable);

document.addEventListener('DOMContentLoaded', loadVehicles);
