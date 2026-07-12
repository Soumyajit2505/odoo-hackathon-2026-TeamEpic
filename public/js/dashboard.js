/**
 * dashboard.js
 * Pulls KPIs from GET /api/dashboard/kpis and status boards from
 * GET /api/vehicles + GET /api/drivers. If the backend isn't up yet
 * (common mid-hackathon), falls back to demo data and shows a banner
 * so it's obvious what's live vs. placeholder.
 */

const VEHICLE_STATUS_PILL = {
  'Available': 'green',
  'On Trip':   'blue',
  'In Shop':   'amber',
  'Retired':   'gray',
};

const DRIVER_STATUS_PILL = {
  'Available': 'green',
  'On Trip':   'blue',
  'Off Duty':  'gray',
  'Suspended': 'red',
};

const DEMO_KPIS = {
  activeVehicles: 18,
  availableVehicles: 11,
  fleetUtilization: 38.9,
  fuelEfficiency: 6.2,
  operationalCost: 184500,
  roi: 0.27,
};

const DEMO_VEHICLES = [
  { registration_number: 'GJ05 AB 3311', type: 'Truck',   status: 'On Trip',   odometer: 88210 },
  { registration_number: 'GJ05 AB 4021', type: 'Van',     status: 'Available', odometer: 41200 },
  { registration_number: 'GJ05 AB 1187', type: 'Truck',   status: 'In Shop',   odometer: 132900 },
  { registration_number: 'GJ05 AB 9902', type: 'Truck',   status: 'Available', odometer: 22750 },
  { registration_number: 'GJ05 AB 6650', type: 'Van',     status: 'Retired',  odometer: 210330 },
  { registration_number: 'GJ05 AB 7734', type: 'Truck',   status: 'On Trip',   odometer: 65590 },
];

const DEMO_DRIVERS = [
  { name: 'R. Patel',   license_category: 'HMV', status: 'On Trip',   safety_score: 94 },
  { name: 'S. Shah',    license_category: 'LMV', status: 'Available', safety_score: 88 },
  { name: 'K. Verma',   license_category: 'HMV', status: 'Suspended', safety_score: 52 },
  { name: 'A. Joshi',   license_category: 'HMV', status: 'Available', safety_score: 97 },
  { name: 'D. Mehta',   license_category: 'LMV', status: 'Off Duty',  safety_score: 79 },
  { name: 'N. Rao',     license_category: 'HMV', status: 'On Trip',   safety_score: 91 },
];

const ROLE_PILL = {
  'Fleet Manager':     'green',
  'Driver':            'blue',
  'Safety Officer':    'amber',
  'Financial Analyst': 'gray',
};

const DEMO_USERS = [
  { name: 'Priya Nair',   email: 'priya.nair@transitops.io',   role: 'Fleet Manager' },
  { name: 'Rahul Desai',  email: 'rahul.desai@transitops.io',  role: 'Safety Officer' },
  { name: 'Meera Iyer',   email: 'meera.iyer@transitops.io',   role: 'Financial Analyst' },
  { name: 'Arjun Sinha',  email: 'arjun.sinha@transitops.io',  role: 'Driver' },
];

  return Number(n).toLocaleString('en-IN', { maximumFractionDigits: digits, minimumFractionDigits: digits });
}

function fmtCurrency(n) {
  return '₹' + Number(n).toLocaleString('en-IN', { maximumFractionDigits: 0 });
}

function showDemoBanner() {
  const banner = document.getElementById('data-banner');
  banner.textContent = 'DEMO DATA — API not reachable, showing placeholder values.';
  banner.classList.add('show');
}

function renderKPIs(k) {
  const cards = [
    { label: 'Active Vehicles',     value: fmtNumber(k.activeVehicles), unit: '', accent: 'var(--signal-green)' },
    { label: 'Available Vehicles',  value: fmtNumber(k.availableVehicles), unit: '', accent: 'var(--signal-blue)' },
    { label: 'Fleet Utilization',   value: fmtNumber(k.fleetUtilization, 1), unit: '%', accent: 'var(--accent)' },
    { label: 'Fuel Efficiency',     value: fmtNumber(k.fuelEfficiency, 1), unit: 'km/L', accent: 'var(--signal-amber)' },
    { label: 'Operational Cost',    value: fmtCurrency(k.operationalCost), unit: '', accent: 'var(--signal-red)' },
  ];

  const row = document.getElementById('kpi-row');
  row.innerHTML = cards.map((c, i) => `
    <div class="kpi-card" style="--kpi-accent:${c.accent}">
      <div class="kpi-label">${c.label}</div>
      <div class="kpi-value">
        <span class="kpi-flap" style="animation-delay:${i * 60}ms">${c.value}</span>
        ${c.unit ? `<span class="unit">${c.unit}</span>` : ''}
      </div>
    </div>
  `).join('');
}

function renderVehicleBoard(vehicles) {
  const tbody = document.getElementById('vehicle-board-body');
  document.getElementById('vehicle-count').textContent = `${vehicles.length} total`;

  if (!vehicles.length) {
    tbody.innerHTML = `<tr class="empty-row"><td colspan="4">No vehicles yet.</td></tr>`;
    return;
  }

  tbody.innerHTML = vehicles.map(v => `
    <tr>
      <td class="primary mono">${v.registration_number}</td>
      <td>${v.type || '—'}</td>
      <td class="mono">${fmtNumber(v.odometer)} km</td>
      <td>
        <span class="pill ${VEHICLE_STATUS_PILL[v.status] || 'gray'}">
          <span class="dot"></span>${v.status}
        </span>
      </td>
    </tr>
  `).join('');
}

function renderDriverBoard(drivers) {
  const tbody = document.getElementById('driver-board-body');
  document.getElementById('driver-count').textContent = `${drivers.length} total`;

  if (!drivers.length) {
    tbody.innerHTML = `<tr class="empty-row"><td colspan="3">No drivers yet.</td></tr>`;
    return;
  }

  tbody.innerHTML = drivers.map(d => `
    <tr>
      <td class="primary">${d.name}</td>
      <td class="mono">${d.safety_score}</td>
      <td>
        <span class="pill ${DRIVER_STATUS_PILL[d.status] || 'gray'}">
          <span class="dot"></span>${d.status}
        </span>
      </td>
    </tr>
  `).join('');
}

function renderUserBoard(users) {
  const tbody = document.getElementById('user-board-body');
  document.getElementById('user-count').textContent = `${users.length} total`;

  if (!users.length) {
    tbody.innerHTML = `<tr class="empty-row"><td colspan="3">No users yet.</td></tr>`;
    return;
  }

  tbody.innerHTML = users.map(u => `
    <tr>
      <td class="primary">${u.name}</td>
      <td class="mono">${u.email}</td>
      <td>
        <span class="pill ${ROLE_PILL[u.role] || 'gray'}">
          <span class="dot"></span>${u.role}
        </span>
      </td>
    </tr>
  `).join('');
}

function tickClock() {
  const el = document.getElementById('clock');
  const now = new Date();
  el.textContent = now.toLocaleString('en-IN', {
    weekday: 'short', hour: '2-digit', minute: '2-digit', second: '2-digit',
  });
}

async function loadDashboard() {
  let usedDemo = false;

  let kpis;
  try {
    kpis = await api.get('/dashboard/kpis');
  } catch (_) {
    kpis = DEMO_KPIS;
    usedDemo = true;
  }
  renderKPIs(kpis);

  let vehicles;
  try {
    vehicles = await api.get('/vehicles');
  } catch (_) {
    vehicles = DEMO_VEHICLES;
    usedDemo = true;
  }
  renderVehicleBoard(vehicles);

  let drivers;
  try {
    drivers = await api.get('/drivers');
  } catch (_) {
    drivers = DEMO_DRIVERS;
    usedDemo = true;
  }
  renderDriverBoard(drivers);

  let users;
  try {
    users = await api.get('/users');
  } catch (_) {
    users = DEMO_USERS;
    usedDemo = true;
  }
  renderUserBoard(users);

  if (usedDemo) showDemoBanner();
}

document.addEventListener('DOMContentLoaded', () => {
  tickClock();
  setInterval(tickClock, 1000);
  loadDashboard();
});
