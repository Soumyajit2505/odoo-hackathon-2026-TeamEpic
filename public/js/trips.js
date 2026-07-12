/**
 * trips.js
 * Trip lifecycle per brain.md §5 business rules:
 *   Draft --dispatch--> Dispatched --complete--> Completed
 *                              \--cancel--> Cancelled
 * Dispatch only offers Available vehicles / Available+licensed drivers.
 * Cargo weight is checked client-side against the selected vehicle's
 * max_load_capacity as a first line of defense — the server (trip.controller)
 * remains the source of truth.
 *
 * Endpoints used: GET/POST /api/trips, POST /api/trips/:id/dispatch,
 * POST /api/trips/:id/complete, POST /api/trips/:id/cancel,
 * GET /api/vehicles, GET /api/drivers.
 * Note: GET /api/trips isn't in brain.md's route table yet — add a plain
 * list route alongside the existing POST /api/trips if it's not there.
 */

const TRIP_STATUS_PILL = {
  'Draft':      'gray',
  'Dispatched': 'blue',
  'Completed':  'green',
  'Cancelled':  'red',
};

const DEMO_VEHICLES = [
  { id: 1, registration_number: 'GJ05 AB 3311', max_load_capacity: 8000, status: 'On Trip' },
  { id: 2, registration_number: 'GJ05 AB 4021', max_load_capacity: 1500, status: 'Available' },
  { id: 4, registration_number: 'GJ05 AB 9902', max_load_capacity: 900,  status: 'Available' },
];

const DEMO_DRIVERS = [
  { id: 1, name: 'R. Patel', status: 'On Trip',   license_expiry: '2027-03-14' },
  { id: 2, name: 'S. Shah',  status: 'Available', license_expiry: '2026-11-02' },
  { id: 4, name: 'A. Joshi', status: 'Available', license_expiry: '2028-06-19' },
];

const DEMO_TRIPS = [
  { id: 101, source: 'Ahmedabad Depot', destination: 'Surat Warehouse', vehicle_registration: 'GJ05 AB 3311', driver_name: 'R. Patel', cargo_weight: 6200, planned_distance: 280, actual_distance: null, status: 'Dispatched' },
  { id: 102, source: 'Vadodara Yard',    destination: 'Rajkot Hub',      vehicle_registration: 'GJ05 AB 6650', driver_name: 'D. Mehta', cargo_weight: 4100, planned_distance: 210, actual_distance: 214, status: 'Completed' },
  { id: 103, source: 'Ahmedabad Depot',  destination: 'Bhavnagar Depot', vehicle_registration: '—', driver_name: '—', cargo_weight: 1200, planned_distance: 190, actual_distance: null, status: 'Draft' },
];

let trips = [];
let vehicles = [];
let drivers = [];

function showDemoBanner() {
  const banner = document.getElementById('data-banner');
  banner.textContent = 'DEMO DATA — API not reachable, showing placeholder values.';
  banner.classList.add('show');
}

function fmtNumber(n) { return n === null || n === undefined ? '—' : Number(n).toLocaleString('en-IN'); }

/* ---------- Load ---------- */

async function loadAll() {
  let usedDemo = false;

  try {
    vehicles = await api.get('/vehicles');
  } catch (_) { vehicles = DEMO_VEHICLES; usedDemo = true; }

  try {
    drivers = await api.get('/drivers');
  } catch (_) { drivers = DEMO_DRIVERS; usedDemo = true; }

  try {
    trips = await api.get('/trips');
  } catch (_) { trips = DEMO_TRIPS; usedDemo = true; }

  if (usedDemo) showDemoBanner();

  populateSelects();
  renderTable();
}

function populateSelects() {
  const vSel = document.getElementById('vehicle_id');
  const dSel = document.getElementById('driver_id');

  const availableVehicles = vehicles.filter(v => v.status === 'Available');
  const today = new Date();
  const availableDrivers = drivers.filter(d =>
    d.status === 'Available' && (!d.license_expiry || new Date(d.license_expiry) >= today)
  );

  vSel.innerHTML = '<option value="">Select an available vehicle…</option>' +
    availableVehicles.map(v => `<option value="${v.id}" data-capacity="${v.max_load_capacity}">${v.registration_number} (max ${fmtNumber(v.max_load_capacity)} kg)</option>`).join('');

  dSel.innerHTML = '<option value="">Select an available driver…</option>' +
    availableDrivers.map(d => `<option value="${d.id}">${d.name}</option>`).join('');
}

/* ---------- Render trip table ---------- */

function renderTable() {
  const statusFilter = document.getElementById('filter-status').value;
  const search = document.getElementById('filter-search').value.trim().toLowerCase();

  let rows = trips;
  if (statusFilter) rows = rows.filter(t => t.status === statusFilter);
  if (search) rows = rows.filter(t =>
    (t.source || '').toLowerCase().includes(search) ||
    (t.destination || '').toLowerCase().includes(search)
  );

  document.getElementById('trip-count').textContent = `${rows.length} of ${trips.length}`;

  const tbody = document.getElementById('trip-table-body');
  if (!rows.length) {
    tbody.innerHTML = `<tr class="empty-row"><td colspan="7">No trips match this filter.</td></tr>`;
    return;
  }

  tbody.innerHTML = rows.map(t => `
    <tr>
      <td class="primary">${t.source} &rarr; ${t.destination}</td>
      <td class="mono">${t.vehicle_registration || t.vehicle_id || '—'}</td>
      <td>${t.driver_name || t.driver_id || '—'}</td>
      <td class="mono">${fmtNumber(t.cargo_weight)} kg</td>
      <td class="mono">${fmtNumber(t.actual_distance ?? t.planned_distance)} km${t.actual_distance ? '' : ' (planned)'}</td>
      <td><span class="pill ${TRIP_STATUS_PILL[t.status] || 'gray'}"><span class="dot"></span>${t.status}</span></td>
      <td class="table-actions">${actionButtons(t)}</td>
    </tr>
  `).join('');
}

function actionButtons(t) {
  if (t.status === 'Draft') {
    return `<button class="icon-btn" onclick="dispatchTrip(${t.id})">Dispatch</button>`;
  }
  if (t.status === 'Dispatched') {
    return `
      <button class="icon-btn" onclick="openComplete(${t.id})">Complete</button>
      <button class="icon-btn danger" onclick="cancelTrip(${t.id})">Cancel</button>
    `;
  }
  return '';
}

/* ---------- Dispatch / Cancel (single-step actions) ---------- */

window.dispatchTrip = async function (id) {
  try {
    await api.post(`/trips/${id}/dispatch`, {});
    await loadAll();
  } catch (err) {
    alert(err.message || 'Could not dispatch trip.');
  }
};

window.cancelTrip = async function (id) {
  if (!confirm('Cancel this dispatched trip? The vehicle and driver will be freed up.')) return;
  try {
    await api.post(`/trips/${id}/cancel`, {});
    await loadAll();
  } catch (err) {
    alert(err.message || 'Could not cancel trip.');
  }
};

/* ---------- New trip modal ---------- */

const modal = document.getElementById('trip-modal');
const form = document.getElementById('trip-form');
const formMsg = document.getElementById('form-msg');

function openModal() { modal.classList.add('show'); }
function closeModal() {
  modal.classList.remove('show');
  form.reset();
  formMsg.classList.remove('show');
  document.querySelectorAll('#trip-form .field-error').forEach(e => e.classList.remove('show'));
}

document.getElementById('add-trip-btn').addEventListener('click', openModal);
document.getElementById('modal-close').addEventListener('click', closeModal);
document.getElementById('cancel-btn').addEventListener('click', closeModal);
modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  formMsg.classList.remove('show', 'error', 'success');
  document.querySelectorAll('#trip-form .field-error').forEach(el => el.classList.remove('show'));

  const source = document.getElementById('source').value.trim();
  const destination = document.getElementById('destination').value.trim();
  const vehicleSel = document.getElementById('vehicle_id');
  const driverSel = document.getElementById('driver_id');
  const cargo_weight = Number(document.getElementById('cargo_weight').value);
  const capacity = Number(vehicleSel.selectedOptions[0]?.dataset.capacity || 0);

  let valid = true;
  if (!source) { document.getElementById('err-source').classList.add('show'); valid = false; }
  if (!destination) { document.getElementById('err-destination').classList.add('show'); valid = false; }
  if (!vehicleSel.value) { document.getElementById('err-vehicle_id').classList.add('show'); valid = false; }
  if (!driverSel.value) { document.getElementById('err-driver_id').classList.add('show'); valid = false; }
  if (!cargo_weight || (capacity && cargo_weight > capacity)) {
    document.getElementById('err-cargo_weight').classList.add('show');
    valid = false;
  }
  if (!valid) return;

  const payload = {
    source,
    destination,
    vehicle_id: Number(vehicleSel.value),
    driver_id: Number(driverSel.value),
    cargo_weight,
    planned_distance: Number(document.getElementById('planned_distance').value || 0),
  };

  const btn = document.getElementById('save-btn');
  btn.disabled = true;
  btn.textContent = 'Creating…';

  try {
    await api.post('/trips', payload);
    formMsg.textContent = 'Draft trip created.';
    formMsg.classList.add('show', 'success');
    await loadAll();
    setTimeout(closeModal, 500);
  } catch (err) {
    formMsg.textContent = err.message || 'Could not create trip.';
    formMsg.classList.add('show', 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Create Draft';
  }
});

/* ---------- Complete trip modal ---------- */

const completeModal = document.getElementById('complete-modal');
const completeForm = document.getElementById('complete-form');
const completeMsg = document.getElementById('complete-msg');

window.openComplete = function (id) {
  document.getElementById('complete-trip-id').value = id;
  completeModal.classList.add('show');
};

function closeCompleteModal() {
  completeModal.classList.remove('show');
  completeForm.reset();
  completeMsg.classList.remove('show');
  document.querySelectorAll('#complete-form .field-error').forEach(e => e.classList.remove('show'));
}

document.getElementById('complete-close').addEventListener('click', closeCompleteModal);
document.getElementById('complete-cancel-btn').addEventListener('click', closeCompleteModal);
completeModal.addEventListener('click', (e) => { if (e.target === completeModal) closeCompleteModal(); });

completeForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  completeMsg.classList.remove('show', 'error', 'success');
  document.querySelectorAll('#complete-form .field-error').forEach(el => el.classList.remove('show'));

  const final_odometer = document.getElementById('final_odometer').value;
  const fuel_consumed = document.getElementById('fuel_consumed').value;

  let valid = true;
  if (!final_odometer) { document.getElementById('err-final_odometer').classList.add('show'); valid = false; }
  if (!fuel_consumed) { document.getElementById('err-fuel_consumed').classList.add('show'); valid = false; }
  if (!valid) return;

  const id = document.getElementById('complete-trip-id').value;
  const btn = document.getElementById('complete-save-btn');
  btn.disabled = true;
  btn.textContent = 'Saving…';

  try {
    await api.post(`/trips/${id}/complete`, {
      final_odometer: Number(final_odometer),
      fuel_consumed: Number(fuel_consumed),
    });
    completeMsg.textContent = 'Trip marked completed.';
    completeMsg.classList.add('show', 'success');
    await loadAll();
    setTimeout(closeCompleteModal, 500);
  } catch (err) {
    completeMsg.textContent = err.message || 'Could not complete trip.';
    completeMsg.classList.add('show', 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Mark Completed';
  }
});

document.getElementById('filter-status').addEventListener('change', renderTable);
document.getElementById('filter-search').addEventListener('input', renderTable);

document.addEventListener('DOMContentLoaded', loadAll);
