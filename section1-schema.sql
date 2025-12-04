-- File: section1-schema.sql
-- Run this in Supabase SQL Editor

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =====================================================
-- TABLE 1: leads
-- =====================================================
CREATE TABLE leads (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL,
    owner_id UUID NOT NULL,
    stage VARCHAR(50) NOT NULL DEFAULT 'new',
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255),
    phone VARCHAR(50),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for common queries on leads
CREATE INDEX idx_leads_owner_id ON leads(owner_id);
CREATE INDEX idx_leads_stage ON leads(stage);
CREATE INDEX idx_leads_created_at ON leads(created_at DESC);
CREATE INDEX idx_leads_tenant_id ON leads(tenant_id);
CREATE INDEX idx_leads_owner_stage ON leads(owner_id, stage); -- Composite for filtering

-- =====================================================
-- TABLE 2: applications
-- =====================================================
CREATE TABLE applications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL,
    lead_id UUID NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'pending',
    program VARCHAR(255),
    application_date DATE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    
    CONSTRAINT fk_applications_lead
        FOREIGN KEY (lead_id)
        REFERENCES leads(id)
        ON DELETE CASCADE
);

-- Indexes for common queries on applications
CREATE INDEX idx_applications_lead_id ON applications(lead_id);
CREATE INDEX idx_applications_tenant_id ON applications(tenant_id);
CREATE INDEX idx_applications_status ON applications(status);

-- =====================================================
-- TABLE 3: tasks
-- =====================================================
CREATE TABLE tasks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL,
    related_id UUID NOT NULL, -- references applications(id)
    type VARCHAR(20) NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    status VARCHAR(50) NOT NULL DEFAULT 'pending',
    due_at TIMESTAMPTZ NOT NULL,
    completed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    
 
    CONSTRAINT fk_tasks_application
        FOREIGN KEY (related_id)
        REFERENCES applications(id)
        ON DELETE CASCADE,
    

    CONSTRAINT chk_tasks_due_at_after_created
        CHECK (due_at >= created_at),
    

    CONSTRAINT chk_tasks_type
        CHECK (type IN ('call', 'email', 'review'))
);

-- Indexes for common queries on tasks
CREATE INDEX idx_tasks_related_id ON tasks(related_id);
CREATE INDEX idx_tasks_tenant_id ON tasks(tenant_id);
CREATE INDEX idx_tasks_due_at ON tasks(due_at) WHERE status != 'completed'; -- Partial index for active tasks
CREATE INDEX idx_tasks_due_today ON tasks(DATE(due_at)) WHERE status != 'completed'; -- For "due today" queries
CREATE INDEX idx_tasks_status ON tasks(status);

-- =====================================================
-- TRIGGERS: Auto-update updated_at timestamp
-- =====================================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_leads_updated_at
    BEFORE UPDATE ON leads
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_applications_updated_at
    BEFORE UPDATE ON applications
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_tasks_updated_at
    BEFORE UPDATE ON tasks
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- COMMENTS (Documentation)
-- =====================================================
COMMENT ON TABLE leads IS 'Stores lead information for potential students';
COMMENT ON TABLE applications IS 'Stores applications submitted by leads';
COMMENT ON TABLE tasks IS 'Stores follow-up tasks related to applications';
COMMENT ON CONSTRAINT chk_tasks_due_at_after_created ON tasks IS 'Ensures task due date is not before creation date';
COMMENT ON CONSTRAINT chk_tasks_type ON tasks IS 'Restricts task types to call, email, or review';