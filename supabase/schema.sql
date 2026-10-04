-- Olixora CRM Database Schema (PostgreSQL)

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Enum Types
CREATE TYPE customer_status AS ENUM ('Lead', 'In Talks', 'Confirmed', 'Past Traveler');
CREATE TYPE trip_product AS ENUM ('Trek', 'Ski Course', 'Tour');
CREATE TYPE trip_status AS ENUM ('Scheduled', 'In-Progress', 'Completed', 'Cancelled');
CREATE TYPE content_status AS ENUM ('Idea', 'Drafted', 'Approved', 'Published');
CREATE TYPE post_type AS ENUM ('Reel', 'Carousel', 'Still');

-- 1. Customers Table
CREATE TABLE customers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    email VARCHAR(255) UNIQUE,
    phone VARCHAR(20),
    whatsapp VARCHAR(20),
    status customer_status DEFAULT 'Lead',
    adventure_readiness_score INT CHECK (adventure_readiness_score BETWEEN 1 AND 10),
    highest_altitude_reached VARCHAR(50),
    medical_flags TEXT,
    dietary_restrictions TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. Trips (Operations) Table
CREATE TABLE trips (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    product_category trip_product NOT NULL,
    name VARCHAR(200) NOT NULL,
    days INT NOT NULL,
    nights INT NOT NULL,
    notes TEXT,
    campaign_start_date DATE,
    campaign_end_date DATE,
    status trip_status DEFAULT 'Scheduled',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 3. Bookings (Junction & Financials) Table
CREATE TABLE bookings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    customer_id UUID REFERENCES customers(id) ON DELETE CASCADE,
    trip_id UUID REFERENCES trips(id) ON DELETE RESTRICT,
    advance_paid DECIMAL(10,2) DEFAULT 0.00,
    total_due DECIMAL(10,2) DEFAULT 0.00,
    gear_requirements JSONB DEFAULT '{}'::jsonb, -- e.g., {"ski_boots": "9", "jacket": "L"}
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 4. Content Calendar (Marketing) Table
CREATE TABLE content_calendar (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    scheduled_date DATE NOT NULL,
    product_category_id UUID REFERENCES trips(id) ON DELETE SET NULL, -- Links post to a specific trip push
    post_type post_type NOT NULL,
    visual_brief TEXT,
    copy_draft TEXT,
    status content_status DEFAULT 'Idea',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 5. Database Triggers (Currently Empty)
-- Capacity tracking triggers have been removed as we no longer track max capacity per trip.
