-- ===========================================
-- TransitOps Seed Data
-- Safe to Execute Multiple Times
-- ===========================================

-- ================================
-- ROLES
-- ================================

INSERT INTO roles (name)
VALUES
('Admin'),
('Fleet Manager'),
('Dispatcher')
ON CONFLICT (name) DO NOTHING;

-- ================================
-- ADMIN USER
-- ================================

INSERT INTO users
(
    name,
    email,
    password_hash,
    role_id
)
VALUES
(
    'Administrator',
    'admin@transitops.com',
    'admin123',
    (SELECT id FROM roles WHERE name='Admin')
)
ON CONFLICT (email) DO NOTHING;

-- ================================
-- VEHICLES
-- ================================

INSERT INTO vehicles
(
    registration_number,
    name,
    type,
    max_load_capacity,
    odometer,
    acquisition_cost,
    status
)
VALUES
(
    'GJ01AB1234',
    'Tata Ace',
    'Mini Truck',
    1200,
    50000,
    750000,
    'Available'
),
(
    'GJ05CD5678',
    'Ashok Leyland Dost',
    'Light Truck',
    2500,
    82000,
    1250000,
    'Available'
)
ON CONFLICT (registration_number) DO NOTHING;

-- ================================
-- DRIVERS
-- ================================

INSERT INTO drivers
(
    name,
    license_number,
    license_category,
    license_expiry,
    contact_number,
    safety_score,
    status
)
VALUES
(
    'Rahul Sharma',
    'DL123456789',
    'LMV',
    '2030-12-31',
    '9876543210',
    98,
    'Available'
),
(
    'Amit Patel',
    'DL987654321',
    'HMV',
    '2029-08-20',
    '9876501234',
    95,
    'Available'
)
ON CONFLICT (license_number) DO NOTHING;