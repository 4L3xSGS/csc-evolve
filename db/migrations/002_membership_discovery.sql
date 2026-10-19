-- EVOLVE: allow authenticated users to discover only their own active memberships.
-- Runtime must set evolve.actor_id from verified OIDC identity, never from a request field.
-- Existing tenant-scoped policies remain in force for all writes and business data.
BEGIN;
CREATE POLICY discover_own_active_memberships ON evolve.memberships
  FOR SELECT
  USING (
    active = true
    AND subject_id = evolve.current_actor()
  );
CREATE POLICY discover_own_organizations ON evolve.organizations
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM evolve.memberships m
      WHERE m.tenant_id = organizations.id
        AND m.subject_id = evolve.current_actor()
        AND m.active = true
    )
  );
COMMIT;
