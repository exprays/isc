# ISC S1 Dedicated Cluster Module
# Creates isolated GCP resources per S1 org

terraform {
  required_providers {
    google = {
      source  = "hashicorp/google"
      version = "~> 5.0"
    }
  }
}

variable "org_id"      { type = string }
variable "org_slug"    { type = string }
variable "gcp_project" { type = string }
variable "region"      { type = string  default = "us-central1" }
variable "image_tag"   { type = string  default = "latest" }

locals {
  prefix   = "isc-s1-${var.org_slug}"
  labels   = { isc_org = var.org_slug, isc_tier = "s1" }
}

# ─── IAM Service Account ───────────────────────────────────────────────────────

resource "google_service_account" "s1" {
  account_id   = "${local.prefix}-sa"
  display_name = "ISC S1 Service Account — ${var.org_slug}"
  project      = var.gcp_project
}

# ─── Cloud Run Services ────────────────────────────────────────────────────────

module "api_gateway" {
  source        = "../cloud-run"
  name          = "${local.prefix}-api"
  image         = "gcr.io/${var.gcp_project}/isc-api:${var.image_tag}"
  region        = var.region
  project       = var.gcp_project
  service_account = google_service_account.s1.email
  min_instances = 1
  max_instances = 10
  labels        = local.labels
  env_vars = {
    ISC_ORG_ID   = var.org_id
    ISC_TIER     = "s1"
    ISC_ORG_SLUG = var.org_slug
  }
}

module "signal_ingest" {
  source        = "../cloud-run"
  name          = "${local.prefix}-ingest"
  image         = "gcr.io/${var.gcp_project}/isc-signal-ingest:${var.image_tag}"
  region        = var.region
  project       = var.gcp_project
  service_account = google_service_account.s1.email
  min_instances = 1
  max_instances = 50
  labels        = local.labels
  env_vars = {
    ISC_ORG_ID = var.org_id
    ISC_TIER   = "s1"
  }
}

module "compliance_svc" {
  source        = "../cloud-run"
  name          = "${local.prefix}-compliance"
  image         = "gcr.io/${var.gcp_project}/isc-compliance-svc:${var.image_tag}"
  region        = var.region
  project       = var.gcp_project
  service_account = google_service_account.s1.email
  min_instances = 1
  max_instances = 5
  labels        = local.labels
  env_vars = {
    ISC_ORG_ID = var.org_id
    ISC_TIER   = "s1"
  }
}

# ─── KMS ──────────────────────────────────────────────────────────────────────

module "kms" {
  source      = "./kms"
  org_slug    = var.org_slug
  gcp_project = var.gcp_project
  region      = var.region
  sa_email    = google_service_account.s1.email
}

# ─── Outputs ──────────────────────────────────────────────────────────────────

output "api_url"        { value = module.api_gateway.url }
output "ingest_url"     { value = module.signal_ingest.url }
output "compliance_url" { value = module.compliance_svc.url }
output "key_ring_id"    { value = module.kms.key_ring_id }
output "key_id"         { value = module.kms.key_id }
output "sa_email"       { value = google_service_account.s1.email }
