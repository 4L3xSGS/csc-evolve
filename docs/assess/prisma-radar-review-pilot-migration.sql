-- Technical-only review register. Do not activate without recorded methodological calibration.
CREATE TABLE public.prisma_radar_reviews (
  tenant_id text NOT NULL,
  objective_id text NOT NULL,
  assessment_id uuid PRIMARY KEY,
  reviewer_id text NOT NULL,
  approved_na text[] NOT NULL,
  rationale text NOT NULL CHECK(length(trim(rationale)) BETWEEN 1 AND 1000),
  idempotency_key uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (tenant_id,objective_id,assessment_id) REFERENCES public.prisma_radar_assessments(tenant_id,objective_id,id)
);
ALTER TABLE public.prisma_radar_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prisma_radar_reviews FORCE ROW LEVEL SECURITY;
CREATE POLICY prisma_review_read ON public.prisma_radar_reviews FOR SELECT USING (
  tenant_id=nullif(current_setting('app.tenant_id',true),'') AND objective_id=nullif(current_setting('app.objective_id',true),'')
  AND EXISTS (SELECT 1 FROM public.prisma_radar_assessments a WHERE a.tenant_id=prisma_radar_reviews.tenant_id
    AND a.objective_id=prisma_radar_reviews.objective_id AND a.id=prisma_radar_reviews.assessment_id)
);
CREATE POLICY prisma_review_write ON public.prisma_radar_reviews FOR INSERT WITH CHECK (
  tenant_id=nullif(current_setting('app.tenant_id',true),'') AND objective_id=nullif(current_setting('app.objective_id',true),'')
  AND reviewer_id=nullif(current_setting('app.actor_id',true),'')
  AND EXISTS (SELECT 1 FROM public.prisma_radar_assessments a WHERE a.tenant_id=prisma_radar_reviews.tenant_id
    AND a.objective_id=prisma_radar_reviews.objective_id AND a.id=prisma_radar_reviews.assessment_id AND a.created_by<>prisma_radar_reviews.reviewer_id)
);
