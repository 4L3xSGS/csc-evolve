-- EVOLVE v1.6 | Audit event immutability and tenant-bound actor stamping.
BEGIN;
CREATE FUNCTION evolve.audit_guard() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF TG_OP <> 'INSERT' THEN
   RAISE EXCEPTION 'Audit events are append-only';
 END IF;
 IF evolve.current_actor() IS NULL THEN
   RAISE EXCEPTION 'Authenticated actor context required';
 END IF;
 IF NEW.actor_subject_id IS DISTINCT FROM evolve.current_actor() THEN
   RAISE EXCEPTION 'Actor mismatch';
 END IF;
 RETURN NEW;
END;
$$;
CREATE TRIGGER audit_append_only BEFORE INSERT OR UPDATE OR DELETE ON evolve.audit_events
FOR EACH ROW EXECUTE FUNCTION evolve.audit_guard();
COMMIT;
