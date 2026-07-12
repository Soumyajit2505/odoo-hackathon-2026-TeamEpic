INSERT INTO roles (name) VALUES
('Admin'),
('Fleet Manager'),
('Safety Officer'),
('Financial Analyst'),
('Driver')
ON CONFLICT (name) DO NOTHING;

INSERT INTO users (name, email, password_hash, role_id)
SELECT 'Administrator', 'admin@transitops.com', '$2b$10$3kQ6fY7T6M9rWQbL1G5Qd.9hmzXNdQy5N1Q0sV7wX4TQ9jHxh94Oq', id
FROM roles WHERE name = 'Admin'
ON CONFLICT (email) DO NOTHING;

INSERT INTO vehicles (registration_number, name, type, max_load_capacity, odometer, acquisition_cost, status)
VALUES
('GJ01AB1234', 'Tata Ace', 'Mini Truck', 1200, 50000, 750000, 'Available'),
('GJ05CD5678', 'Ashok Leyland Dost', 'Light Truck', 2500, 82000, 1250000, 'Available')
ON CONFLICT (registration_number) DO NOTHING;

INSERT INTO drivers (name, license_number, license_category, license_expiry, contact_number, safety_score, status)
VALUES
('Rahul Sharma', 'DL123456789', 'LMV', '2030-12-31', '9876543210', 98, 'Available'),
('Amit Patel', 'DL987654321', 'HMV', '2030-08-20', '9876501234', 95, 'Available')
ON CONFLICT (license_number) DO NOTHING;
