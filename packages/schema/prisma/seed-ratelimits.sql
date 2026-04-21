INSERT INTO "RateLimitRule" (id, endpoint, "maxRequests", "windowSec", "burstMax", enabled)
VALUES
  (gen_random_uuid()::text, 'POST /v1/signals',           10000, 60,  500,  true),
  (gen_random_uuid()::text, 'POST /v1/signals/batch',     1000,  60,  100,  true),
  (gen_random_uuid()::text, 'GET /v1/orgs/*/signals',     100,   60,  20,   true),
  (gen_random_uuid()::text, 'POST /v1/orgs/*/pipelines',  50,    60,  10,   true),
  (gen_random_uuid()::text, 'POST /v1/pipelines/*/deploy',10,    60,  5,    true),
  (gen_random_uuid()::text, 'POST /v1/labs/*/replay',     20,    60,  5,    true),
  (gen_random_uuid()::text, 'POST /v1/billing/*',         5,     60,  2,    true)
ON CONFLICT (endpoint) DO NOTHING;
