-- Sample seed data for TransitOps
-- NOTE: password_hash values here are placeholders. Use POST /api/auth/signup to create working passwords for seeded users.

INSERT INTO roles (name) VALUES
('Fleet Manager'),
('Driver'),
('Safety Officer'),
('Financial Analyst')
ON CONFLICT (name) DO NOTHING;

INSERT INTO users (name, email, password_hash, role_id)
VALUES
('Mira Gupta', 'fleetmanager@transitops.com', '$2b$10$examplehash', (SELECT id FROM roles WHERE name = 'Fleet Manager')),
('Rohan Singh', 'driver@transitops.com', '$2b$10$examplehash', (SELECT id FROM roles WHERE name = 'Driver')),
('Neha Joshi', 'safetyofficer@transitops.com', '$2b$10$examplehash', (SELECT id FROM roles WHERE name = 'Safety Officer')),
('Amit Sharma', 'financialanalyst@transitops.com', '$2b$10$examplehash', (SELECT id FROM roles WHERE name = 'Financial Analyst'))
ON CONFLICT (email) DO NOTHING;

INSERT INTO vehicles (registration_number, name, type, max_load_capacity, odometer, acquisition_cost, status)
VALUES
('TRN-101', 'Van-01', 'Van', 500, 12000, 45000, 'Available'),
('TRN-102', 'Truck-02', 'Truck', 2000, 56000, 110000, 'Available'),
('TRN-103', 'Bike-03', 'Bike', 200, 3200, 12000, 'Available'),
('TRN-104', 'Shop-04', 'Truck', 1500, 88000, 98000, 'In Shop'),
('TRN-105', 'Old-05', 'Van', 1200, 210000, 65000, 'Retired')
ON CONFLICT (registration_number) DO NOTHING;

INSERT INTO drivers (name, license_number, license_category, license_expiry, contact_number, safety_score, status)
VALUES
('Priya Singh', 'DL000111222', 'LMV', '2028-11-30', '9812345678', 95, 'Available'),
('Samir Khan', 'DL000222333', 'HMV', '2029-06-15', '9823456789', 92, 'Available'),
('Leela Nair', 'DL000333444', 'LMV', '2030-04-20', '9834567890', 90, 'Available'),
('Rohit Mehta', 'DL000444555', 'HMV', '2029-01-10', '9845678901', 80, 'Suspended'),
('Anjali Desai', 'DL000555666', 'LMV', '2022-09-30', '9856789012', 88, 'Available')
ON CONFLICT (license_number) DO NOTHING;

INSERT INTO trips (source, destination, vehicle_id, driver_id, cargo_weight, planned_distance, actual_distance, fuel_consumed, status)
VALUES
('Depot A', 'Client X', (SELECT id FROM vehicles WHERE registration_number = 'TRN-101'), (SELECT id FROM drivers WHERE license_number = 'DL000111222'), 300, 120, 118, 12.5, 'Completed'),
('Depot B', 'Client Y', (SELECT id FROM vehicles WHERE registration_number = 'TRN-102'), (SELECT id FROM drivers WHERE license_number = 'DL000222333'), 150, 60, NULL, NULL, 'Cancelled');

INSERT INTO fuel_logs (vehicle_id, liters, cost, log_date)
VALUES
((SELECT id FROM vehicles WHERE registration_number = 'TRN-101'), 48, 192.00, '2026-06-28'),
((SELECT id FROM vehicles WHERE registration_number = 'TRN-102'), 68, 272.00, '2026-06-29');

INSERT INTO expenses (vehicle_id, type, amount, expense_date)
VALUES
((SELECT id FROM vehicles WHERE registration_number = 'TRN-101'), 'Toll', 42.50, '2026-06-27'),
((SELECT id FROM vehicles WHERE registration_number = 'TRN-104'), 'Tire Repair', 135.00, '2026-06-26');

INSERT INTO maintenance_logs (vehicle_id, description, cost, status)
VALUES
((SELECT id FROM vehicles WHERE registration_number = 'TRN-104'), 'Engine diagnostics and brake check', 320.00, 'Active');
