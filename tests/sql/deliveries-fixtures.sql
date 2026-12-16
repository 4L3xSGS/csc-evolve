-- Isolated test DB only. No inherited role or app-owned table.
GRANT SELECT,INSERT ON public.evolve_deliveries,public.evolve_delivery_reviews,public.evolve_library_documents,
 public.evolve_library_versions,public.evolve_library_content,public.evolve_optimizations TO evolve_review_runtime;
GRANT UPDATE (current_version,updated_at) ON public.evolve_library_documents TO evolve_review_runtime;
GRANT SELECT ON public.evolve_library_access,public.evolve_observations,public.evolve_metrics,public.evolve_active_measurements TO evolve_review_runtime;
GRANT INSERT ON public.evolve_library_audit TO evolve_review_runtime;
INSERT INTO evolve_library_access VALUES ('f1-tenant-a','f1-reviewer-a',true,false),
 ('f1-tenant-a','prisma-independent-reviewer',false,false),('f1-tenant-b','f1-reviewer-b',true,false);
INSERT INTO f1_assess_objective_evidence(tenant_id,objective_id,evidence_ref)
 VALUES('f1-tenant-a','f1-obj-a','delivery-ref'),('f1-tenant-a','f1-obj-a','delivery-prior');
INSERT INTO evolve_cases(id,tenant_id,objective_id,title,phase,status,created_by)
 SELECT c,'f1-tenant-a','f1-obj-a','Ensaio descartável','assess','approved','f1-reviewer-a'
 FROM unnest(ARRAY['delivery-case','delivery-browser','delivery-manual','delivery-auto']) c;
INSERT INTO evolve_evidence(id,tenant_id,objective_id,case_id,source_ref,captured_at,created_by)
 SELECT id||'-ref',tenant_id,objective_id,id,'delivery-ref',now(),created_by FROM evolve_cases WHERE id LIKE 'delivery-%';
INSERT INTO evolve_metrics(id,tenant_id,objective_id,case_id,name,unit,baseline,target,direction,created_by)
 VALUES('kpi-tests','f1-tenant-a','f1-obj-a','delivery-case','Prazo','dias',12,5,'decrease','f1-reviewer-a');
INSERT INTO evolve_observations(id,tenant_id,objective_id,metric_id,value,source_ref,measured_at,created_by)
 VALUES('old-test','f1-tenant-a','f1-obj-a','kpi-tests',10,'delivery-prior',now()-interval '2 days','f1-reviewer-a'),
 ('new-test','f1-tenant-a','f1-obj-a','kpi-tests',8,'delivery-ref',now()-interval '1 day','f1-reviewer-a');
GRANT SELECT,INSERT ON public.evolve_metric_acceptances TO evolve_review_runtime;
GRANT SELECT ON public.evolve_actions,public.evolve_current_handoffs TO evolve_review_runtime;
GRANT UPDATE (status,version) ON public.evolve_actions TO evolve_review_runtime;
GRANT UPDATE (decision,version) ON public.evolve_optimizations TO evolve_review_runtime;
INSERT INTO evolve_actions(id,tenant_id,objective_id,case_id,description,owner_id,created_by)
 VALUES('action-test','f1-tenant-a','f1-obj-a','delivery-case','Verificar fila','responsavel','f1-reviewer-a');
GRANT SELECT ON public.evolve_benefit_reviewers TO evolve_review_runtime;
GRANT SELECT,INSERT ON public.evolve_benefits TO evolve_review_runtime;
GRANT UPDATE (validator,rationale,validated_at) ON public.evolve_benefits TO evolve_review_runtime;
INSERT INTO evolve_benefit_reviewers VALUES ('f1-tenant-a','f1-obj-a','prisma-independent-reviewer');
