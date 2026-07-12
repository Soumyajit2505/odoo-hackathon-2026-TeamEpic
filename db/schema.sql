-- ===========================================
-- TransitOps Database Schema
-- PostgreSQL
-- ===========================================

-- Drop existing tables (Development Only)

DROP TABLE IF EXISTS expenses CASCADE;
DROP TABLE IF EXISTS fuel_logs CASCADE;
DROP TABLE IF EXISTS maintenance_logs CASCADE;
DROP TABLE IF EXISTS trips CASCADE;
DROP TABLE IF EXISTS drivers CASCADE;
DROP TABLE IF EXISTS vehicles CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP TABLE IF EXISTS roles CASCADE;

-- ===========================================
-- ROLES
-- ===========================================

CREATE TABLE roles (

    id SERIAL PRIMARY KEY,

    name VARCHAR(50) UNIQUE NOT NULL,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP

);

-- ===========================================
-- USERS
-- ===========================================

CREATE TABLE users (

    id SERIAL PRIMARY KEY,

    name VARCHAR(100) NOT NULL,

    email VARCHAR(100) UNIQUE NOT NULL,

    password_hash TEXT NOT NULL,

    role_id INTEGER NOT NULL,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (role_id)
        REFERENCES roles(id)

);

-- ===========================================
-- VEHICLES
-- ===========================================

CREATE TABLE vehicles (

    id SERIAL PRIMARY KEY,

    registration_number VARCHAR(50)
    UNIQUE
    NOT NULL,

    name VARCHAR(100)
    NOT NULL,

    type VARCHAR(50)
    NOT NULL,

    max_load_capacity NUMERIC(10,2)
    NOT NULL,

    odometer NUMERIC(10,2)
    DEFAULT 0,

    acquisition_cost NUMERIC(12,2)
    DEFAULT 0,

    status VARCHAR(20)
    NOT NULL
    DEFAULT 'Available'

    CHECK
    (
        status IN
        (
            'Available',
            'On Trip',
            'In Shop',
            'Retired'
        )
    ),

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP

);

-- ===========================================
-- DRIVERS
-- ===========================================

CREATE TABLE drivers (

    id SERIAL PRIMARY KEY,

    name VARCHAR(100)
    NOT NULL,

    license_number VARCHAR(50)
    UNIQUE
    NOT NULL,

    license_category VARCHAR(50)
    NOT NULL,

    license_expiry DATE
    NOT NULL,

    contact_number VARCHAR(20),

    safety_score NUMERIC(5,2)
    DEFAULT 100,

    status VARCHAR(20)
    DEFAULT 'Available'

    CHECK
    (
        status IN
        (
            'Available',
            'On Trip',
            'Off Duty',
            'Suspended'
        )
    ),

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP

);

-- ===========================================
-- TRIPS
-- ===========================================

CREATE TABLE trips (

    id SERIAL PRIMARY KEY,

    source VARCHAR(100)
    NOT NULL,

    destination VARCHAR(100)
    NOT NULL,

    vehicle_id INTEGER
    NOT NULL,

    driver_id INTEGER
    NOT NULL,

    cargo_weight NUMERIC(10,2)
    NOT NULL,

    planned_distance NUMERIC(10,2)
    NOT NULL,

    actual_distance NUMERIC(10,2),

    fuel_consumed NUMERIC(10,2),

    status VARCHAR(20)

    DEFAULT 'Draft'

    CHECK
    (
        status IN
        (
            'Draft',
            'Dispatched',
            'Completed',
            'Cancelled'
        )
    ),

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (vehicle_id)
        REFERENCES vehicles(id),

    FOREIGN KEY (driver_id)
        REFERENCES drivers(id)

);

-- ===========================================
-- MAINTENANCE LOGS
-- ===========================================

CREATE TABLE maintenance_logs (

    id SERIAL PRIMARY KEY,

    vehicle_id INTEGER
    NOT NULL,

    description VARCHAR(200)
    NOT NULL,

    cost NUMERIC(10,2)
    DEFAULT 0,

    status VARCHAR(20)

    DEFAULT 'Active'

    CHECK
    (
        status IN
        (
            'Active',
            'Closed'
        )
    ),

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    closed_at TIMESTAMP,

    FOREIGN KEY (vehicle_id)
        REFERENCES vehicles(id)

);

-- ===========================================
-- FUEL LOGS
-- ===========================================

CREATE TABLE fuel_logs (

    id SERIAL PRIMARY KEY,

    vehicle_id INTEGER
    NOT NULL,

    liters NUMERIC(10,2)
    NOT NULL,

    cost NUMERIC(10,2)
    NOT NULL,

    log_date DATE
    NOT NULL,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (vehicle_id)
        REFERENCES vehicles(id)

);

-- ===========================================
-- EXPENSES
-- ===========================================

CREATE TABLE expenses (

    id SERIAL PRIMARY KEY,

    vehicle_id INTEGER
    NOT NULL,

    type VARCHAR(50)
    NOT NULL,

    amount NUMERIC(10,2)
    NOT NULL,

    expense_date DATE
    NOT NULL,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (vehicle_id)
        REFERENCES vehicles(id)

);

-- ===========================================
-- INDEXES
-- ===========================================

CREATE INDEX idx_vehicle_status
ON vehicles(status);

CREATE INDEX idx_vehicle_registration
ON vehicles(registration_number);

CREATE INDEX idx_driver_status
ON drivers(status);

CREATE INDEX idx_driver_license
ON drivers(license_number);

CREATE INDEX idx_trip_status
ON trips(status);

CREATE INDEX idx_trip_vehicle
ON trips(vehicle_id);

CREATE INDEX idx_trip_driver
ON trips(driver_id);