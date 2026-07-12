/**
 * drivers.js
 * Full driver roster: list + filter + add/edit via modal.
 * Talks to GET/POST /api/drivers and PUT /api/drivers/:id.
 * Falls back to demo data if the API isn't reachable yet.
 * Expired licenses are flagged red — dispatch must block these per the
 * business rules in brain.md section 5.
 */

const DRIVER_STATUS_PILL = {
  'Available': 'green',
  'On Trip':   'blue',
  'Off Duty':  'gray',
  'Suspended': 'red',
};

const DEMO_DRIVERS = [
  { id: 1, name: 'R. Patel', license_number: 'GJ-0519-2019-0044321', license_category: 'HMV', license_expiry: '2027-03-14', contact_number: '9825011223', safety_score: 94, status: 'On Trip' },
  { id: 2, name: 'S. Shah',  license_number: 'GJ-0519-2020-0071120', license_category: 'LMV', license_expiry: '2026-11-02', contact_number: '9825044556', safety_score: 88, status: 'Available' },
  { id: 3, name: 'K. Verma', license_number: 'GJ-0519-2018-0032214', license_category: 'HMV', license_expiry: '2026-01-30', contact_number: '9825077889', safety_score: 52, status: 'Suspended' },
  { id: 4, name: 'A. Joshi', license_number: 'GJ-0519-2021-0099432', license_category: 'HMV', license_expiry: '2028-06-19', contact_number: '9825033445', safety_score: 97, status: 'Available' },
  { id: 5, name: 'D. Mehta', license_number: 'GJ-0519-2017-0011983', license_category: 'LMV', license_expiry: '2026-05-01', contact_number: '9825066778', safety_score: 79, status: 'Off Duty' },
];

let drivers = [];

function fmtDate(d) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function isExpired(d) {
  if (!d) return false;
  return new Date(d) < new Date();
}

function showDemoBanner() {
  const banner = document.getElementById('data-banner');
  banner.textContent = 'DEMO DATA — API not reachable, showing placeholder values.';
  banner.classList.add('show');
}

function renderTable() {
  const statusFilter = document.getElementById('filter-status').value;
  const search = document.getElementById('filter-search').value.trim().toLowerCase();

  let rows = drivers;
  if (statusFilter) rows = rows.filter(d => d.status === statusFilter);
  if (search) rows = rows.filter(d =>
    (d.name || '').toLowerCase().includes(search) ||
    (d.license_number || '').toLowerCase().includes(search)
  );

  document.getElementById('driver-count').textContent = `${rows.length} of ${drivers.length}`;

  const tbody = document.getElementById('driver-table-body');
  if (!rows.length) {
    tbody.innerHTML = `<tr class="empty-row"><td colspan="8">No drivers match this filter.</td></tr>`;
    return;
  }

  tbody.innerHTML = rows.map(d => `
    <tr>
      <td class="primary">${d.name}</td>
      <td class="mono">${d.license_number}</td>
      <td>${d.license_category || '—'}</td>
      <td class="mono" style="${isExpired(d.license_expiry) ? 'color:var(--signal-red)' : ''}">
        ${fmtDate(d.license_expiry)}${isExpired(d.license_expiry) ? ' · expired' : ''}
      </td>
      <td class="mono">${d.contact_number || '—'}</td>
      <td class="mono">${d.safety_score}</td>
      <td><span class="pill ${DRIVER_STATUS_PILL[d.status] || 'gray'}"><span class="dot"></span>${d.status}</span></td>
      <td class="table-actions">
        <button class="icon-btn" onclick="openEdit(${d.id})">Edit</button>
      </td>
    </tr>
  `).join('');
}

async function loadDrivers() {
  try {
    drivers = await api.get('/drivers');
  } catch (_) {
    drivers = DEMO_DRIVERS;
    showDemoBanner();
  }
  renderTable();
}

/* ---------- Modal handling ---------- */

const modal = document.getElementById('driver-modal');
const form = document.getElementById('driver-form');
const formMsg = document.getElementById('form-msg');

function openModal() { modal.classList.add('show'); }
function closeModal() {
  modal.classList.remove('show');
  form.reset();
  formMsg.classList.remove('show');
  document.querySelectorAll('.field-error').forEach(e => e.classList.remove('show'));
}

function openAdd() {
  document.getElementById('modal-title').textContent = 'Add Driver';
  document.getElementById('driver-id').value = '';
  openModal();
}

window.openEdit = function (id) {
  const d = drivers.find(x => x.id === id);
  if (!d) return;
  document.getElementById('modal-title').textContent = 'Edit Driver';
  document.getElementById('driver-id').value = d.id;
  document.getElementById('name').value = d.name || '';
  document.getElementById('license_number').value = d.license_number || '';
  document.getElementById('license_category').value = d.license_category || 'LMV';
  document.getElementById('license_expiry').value = d.license_expiry ? d.license_expiry.slice(0, 10) : '';
  document.getElementById('contact_number').value = d.contact_number || '';
  document.getElementById('safety_score').value = d.safety_score ?? 100;
  document.getElementById('status').value = d.status || 'Available';
  openModal();
};

document.getElementById('add-driver-btn').addEventListener('click', openAdd);
document.getElementById('modal-close').addEventListener('click', closeModal);
document.getElementById('cancel-btn').addEventListener('click', closeModal);
modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  formMsg.classList.remove('show');
  document.querySelectorAll('.field-error').forEach(el => el.classList.remove('show'));

  const name = document.getElementById('name').value.trim();
  const license_number = document.getElementById('license_number').value.trim();
  const license_expiry = document.getElementById('license_expiry').value;

  let valid = true;
  if (!name) { document.getElementById('err-name').classList.add('show'); valid = false; }
  if (!license_number) { document.getElementById('err-license_number').classList.add('show'); valid = false; }
  if (!license_expiry) { document.getElementById('err-license_expiry').classList.add('show'); valid = false; }
  if (!valid) return;

  const payload = {
    name,
    license_number,
    license_category: document.getElementById('license_category').value,
    license_expiry,
    contact_number: document.getElementById('contact_number').value.trim(),
    safety_score: Number(document.getElementById('safety_score').value || 100),
    status: document.getElementById('status').value,
  };

  const id = document.getElementById('driver-id').value;
  const saveBtn = document.getElementById('save-btn');
  saveBtn.disabled = true;
  saveBtn.textContent = 'Saving…';

  try {
    if (id) {
      await api.put(`/drivers/${id}`, payload);
    } else {
      await api.post('/drivers', payload);
    }
    formMsg.textContent = 'Driver saved.';
    formMsg.classList.add('show', 'success');
    await loadDrivers();
    setTimeout(closeModal, 600);
  } catch (err) {
    formMsg.textContent = err.message || 'Could not save driver. Is the license number unique?';
    formMsg.classList.add('show', 'error');
  } finally {
    saveBtn.disabled = false;
    saveBtn.textContent = 'Save Driver';
  }
});

document.getElementById('filter-status').addEventListener('change', renderTable);
document.getElementById('filter-search').addEventListener('input', renderTable);

document.addEventListener('DOMContentLoaded', loadDrivers);
