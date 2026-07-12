const request = require('supertest');
const app = require('../server');

let token;
let createdTripId;

describe('TransitOps basic flows', () => {
  jest.setTimeout(20000);

  test('signup -> login -> get vehicles', async () => {
    const email = `itest_${Date.now()}@example.com`;
    const password = 'TestPass123!';

    const signupRes = await request(app).post('/api/auth/signup').send({ name: 'IT Test', email, password, roleId: 2 });
    expect([200,201,409]).toContain(signupRes.status);

    const loginRes = await request(app).post('/api/auth/login').send({ email, password });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.token).toBeTruthy();
    token = loginRes.body.token;

    const vehiclesRes = await request(app).get('/api/vehicles').set('Authorization', `Bearer ${token}`);
    expect(vehiclesRes.status).toBe(200);
    expect(Array.isArray(vehiclesRes.body.vehicles)).toBeTruthy();
  });

  test('create, dispatch, and complete trip', async () => {
    // Use seeded vehicle and driver ids (1)
    const createRes = await request(app).post('/api/trips').set('Authorization', `Bearer ${token}`).send({ source: 'X', destination: 'Y', vehicle_id: 1, driver_id: 1, cargo_weight: 100, planned_distance: 10 });
    expect(createRes.status).toBe(201);
    createdTripId = createRes.body.trip.id;

    const dispatchRes = await request(app).post(`/api/trips/${createdTripId}/dispatch`).set('Authorization', `Bearer ${token}`);
    expect(dispatchRes.status).toBe(200);
    expect(dispatchRes.body.trip.status).toBe('Dispatched');

    const completeRes = await request(app).post(`/api/trips/${createdTripId}/complete`).set('Authorization', `Bearer ${token}`).send({ actual_distance: 10, fuel_consumed: 2 });
    expect(completeRes.status).toBe(200);
    expect(completeRes.body.trip.status).toBe('Completed');
  });

  test('fleet manager can create vehicle, maintenance, fuel logs and reports accessible', async () => {
    // Create vehicle
    const vehicleRes = await request(app).post('/api/vehicles').set('Authorization', `Bearer ${token}`).send({ registration_number: `REG${Date.now()}`, name: 'Test Truck', type: 'Truck', max_load_capacity: 1000, odometer: 0, acquisition_cost: 100000 });
    expect(vehicleRes.status).toBe(201);
    const vehicleId = vehicleRes.body.vehicle.id;

    // Create maintenance (Fleet Manager only)
    const maintRes = await request(app).post('/api/maintenance').set('Authorization', `Bearer ${token}`).send({ vehicle_id: vehicleId, description: 'Oil change', cost: 50 });
    expect(maintRes.status).toBe(201);
    const maintId = maintRes.body.maintenance.id;

    // Close maintenance
    const closeRes = await request(app).put(`/api/maintenance/${maintId}/close`).set('Authorization', `Bearer ${token}`);
    expect(closeRes.status).toBe(200);

    // Create fuel log
    const fuelRes = await request(app).post('/api/fuel-logs').set('Authorization', `Bearer ${token}`).send({ vehicle_id: vehicleId, liters: 40, cost: 80, log_date: '2026-07-12' });
    expect(fuelRes.status).toBe(201);

    // Create expense
    const expenseRes = await request(app).post('/api/fuel-logs/expense').set('Authorization', `Bearer ${token}`).send({ vehicle_id: vehicleId, type: 'Toll', amount: 5, expense_date: '2026-07-12' });
    expect(expenseRes.status).toBe(201);

    // Reports
    const fuelEff = await request(app).get('/api/reports/fuel-efficiency').set('Authorization', `Bearer ${token}`);
    expect(fuelEff.status).toBe(200);

    const opCost = await request(app).get('/api/reports/operational-cost').set('Authorization', `Bearer ${token}`);
    expect(opCost.status).toBe(200);

    const roi = await request(app).get('/api/reports/roi').set('Authorization', `Bearer ${token}`);
    expect(roi.status).toBe(200);

    const csv = await request(app).get('/api/reports/export').set('Authorization', `Bearer ${token}`);
    expect(csv.status).toBe(200);
    expect(csv.header['content-type']).toMatch(/text\/csv/);
  });

  test('role-based access: driver cannot create vehicle', async () => {
    // create driver-role user (roleId 5 per seed)
    const email = `driver_${Date.now()}@example.com`;
    const password = 'DriverPass1!';
    const signupRes = await request(app).post('/api/auth/signup').send({ name: 'Driver User', email, password, roleId: 5 });
    expect([200,201,409]).toContain(signupRes.status);

    const loginRes = await request(app).post('/api/auth/login').send({ email, password });
    expect(loginRes.status).toBe(200);
    const driverToken = loginRes.body.token;

    const createVehicleRes = await request(app).post('/api/vehicles').set('Authorization', `Bearer ${driverToken}`).send({ registration_number: `REGX${Date.now()}`, name: 'Not Allowed', type: 'Truck', max_load_capacity: 500 });
    expect([401,403]).toContain(createVehicleRes.status);
  });
});
