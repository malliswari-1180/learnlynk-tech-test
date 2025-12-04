-- File: section2-rls-policies.sql
-- Run this in Supabase SQL Editor after section1-schema.sql

-- =====================================================
-- SETUP: Create supporting tables
-- =====================================================
CREATE TABLE IF NOT EXISTS user_teams (
    user_id UUID NOT NULL,
    team_id UUID NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (user_id, team_id)
);

CREATE TABLE IF NOT EXISTS teams (
    team_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_user_teams_user_id ON user_teams(user_id);
CREATE INDEX idx_user_teams_team_id ON user_teams(team_id);

-- =====================================================
-- ENABLE RLS on leads table
-- =====================================================
ALTER TABLE leads ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- RLS POLICY: SELECT on leads
-- =====================================================
-- Counselors can only read leads assigned to them OR their team
-- Admins can read all leads

CREATE POLICY "leads_select_policy"
ON leads
FOR SELECT
USING (
   
    (auth.jwt()->>'role' = 'admin')
    OR
    
    (
        auth.jwt()->>'role' = 'counselor' 
        AND owner_id = auth.uid()
    )
    OR
   
    (
        auth.jwt()->>'role' = 'counselor'
        AND owner_id IN (
            SELECT ut.user_id
            FROM user_teams ut
            WHERE ut.team_id IN (
                SELECT team_id
                FROM user_teams
                WHERE user_id = auth.uid()
            )
        )
    )
);


CREATE POLICY "leads_insert_policy"
ON leads
FOR INSERT
WITH CHECK (
    
    (auth.jwt()->>'role' = 'admin')
    OR

    (
        auth.jwt()->>'role' = 'counselor'
        AND owner_id = auth.uid()
    )
    OR

    (
        auth.jwt()->>'role' = 'counselor'
        AND owner_id IN (
            SELECT ut.user_id
            FROM user_teams ut
            WHERE ut.team_id IN (
                SELECT team_id
                FROM user_teams
                WHERE user_id = auth.uid()
            )
        )
    )
);


CREATE POLICY "leads_update_policy"
ON leads
FOR UPDATE
USING (
    (auth.jwt()->>'role' = 'admin')
    OR
    (
        auth.jwt()->>'role' = 'counselor' 
        AND (
            owner_id = auth.uid()
            OR
            owner_id IN (
                SELECT ut.user_id
                FROM user_teams ut
                WHERE ut.team_id IN (
                    SELECT team_id FROM user_teams WHERE user_id = auth.uid()
                )
            )
        )
    )
);


CREATE POLICY "leads_delete_policy"
ON leads
FOR DELETE
USING (
    auth.jwt()->>'role' = 'admin'
);


COMMENT ON POLICY "leads_select_policy" ON leads IS 
'Allows admins to read all leads; counselors can only read leads assigned to them or their team';

COMMENT ON POLICY "leads_insert_policy" ON leads IS 
'Allows admins to create any lead; counselors can only create leads for themselves or team members';