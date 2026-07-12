const fuelTable = document.getElementById('fuelEfficiencyTable');
const operationalTable = document.getElementById('operationalCostTable');
const roiTable = document.getElementById('roiTable');
const error = document.getElementById('error');
const logoutBtn = document.getElementById('logoutBtn');
logoutBtn.addEventListener('click', logout);
function renderRows(table, rows, columns) {
  table.innerHTML = rows.map((item) => `<tr>${columns.map((key) => `<td>${item[key] ?? '-'}</td>`).join('')}</tr>`).join('');
}
window.addEventListener('DOMContentLoaded', async () => {
  requireAuth();
  try {
    error.textContent = '';
    const fuel = await apiFetch('/reports/fuel-efficiency');
    const cost = await apiFetch('/reports/operational-cost');
    const roi = await apiFetch('/reports/roi');
    renderRows(fuelTable, fuel.fuelEfficiency || [], ['name','total_distance','total_liters','fuel_efficiency']);
    renderRows(operationalTable, cost.operationalCost || [], ['name','fuel_cost','maintenance_cost','total_cost']);
    renderRows(roiTable, roi.roi || [], ['name','acquisition_cost','total_cost','roi']);
  } catch (err) {
    error.textContent = err.message;
  }
});
