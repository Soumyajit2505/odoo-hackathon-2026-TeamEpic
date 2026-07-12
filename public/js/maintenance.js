const form = document.getElementById('maintenanceForm');
const vehicleSelect = document.getElementById('maintenanceVehicle');
const descriptionInput = document.getElementById('maintenanceDescription');
const costInput = document.getElementById('maintenanceCost');
const table = document.getElementById('maintenanceTable');
const error = document.getElementById('error');
const logoutBtn = document.getElementById('logoutBtn');
logoutBtn.addEventListener('click', logout);
let maintenanceLogs = [];
function formatDate(value) {
  return value ? new Date(value).toISOString().split('T')[0] : '-';
}
function renderTable() {
  table.innerHTML = maintenanceLogs.map((log) => {
    const action = log.status === 'Active' ? `<button class="btn primary" data-close="${log.id}">Close</button>` : '';
    return `<tr><td>${log.id}</td><td>${log.vehicle_name || log.vehicle_id}</td><td>${log.description}</td><td>${log.cost}</td><td><span class="badge ${log.status === 'Active' ? 'blue' : 'green'}">${log.status}</span></td><td>${formatDate(log.created_at)}</td><td>${formatDate(log.closed_at)}</td><td>${action}</td></tr>`;
  }).join('');
}
async function loadVehicles() {
  const data = await apiFetch('/vehicles');
  const vehicles = data?.vehicles || [];
  vehicleSelect.innerHTML = vehicles.map((vehicle) => `<option value="${vehicle.id}">${vehicle.registration_number} - ${vehicle.name}</option>`).join('');
}
async function loadMaintenance() {
  try {
    const data = await apiFetch('/maintenance');
    maintenanceLogs = data?.maintenanceLogs || [];
  } catch {
    maintenanceLogs = [];
  }
  renderTable();
}
form.addEventListener('submit', async (event) => {
  event.preventDefault();
  error.textContent = '';
  try {
    const body = {
      vehicle_id: Number(vehicleSelect.value),
      description: descriptionInput.value.trim(),
      cost: Number(costInput.value) || 0,
    };
    const result = await apiFetch('/maintenance', { method: 'POST', body: JSON.stringify(body) });
    maintenanceLogs.unshift({ ...result.maintenance, vehicle_name: vehicleSelect.selectedOptions[0]?.textContent });
    renderTable();
    form.reset();
  } catch (err) {
    error.textContent = err.message;
  }
});
table.addEventListener('click', async (event) => {
  const id = event.target.dataset.close;
  if (!id) return;
  error.textContent = '';
  try {
    const result = await apiFetch(`/maintenance/${id}/close`, { method: 'PUT' });
    maintenanceLogs = maintenanceLogs.map((log) => (log.id === Number(id) ? { ...result.maintenance, vehicle_name: log.vehicle_name } : log));
    renderTable();
  } catch (err) {
    error.textContent = err.message;
  }
});
window.addEventListener('DOMContentLoaded', async () => { requireAuth(); await Promise.all([loadVehicles(), loadMaintenance()]); });
