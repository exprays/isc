variable "org_slug"    { type = string }
variable "gcp_project" { type = string }
variable "region"      { type = string }
variable "sa_email"    { type = string }

resource "google_kms_key_ring" "s1" {
  name     = "isc-s1-${var.org_slug}-keyring"
  location = var.region
  project  = var.gcp_project
}

resource "google_kms_crypto_key" "s1" {
  name            = "isc-s1-${var.org_slug}-key"
  key_ring        = google_kms_key_ring.s1.id
  rotation_period = "7776000s" # 90 days

  lifecycle {
    prevent_destroy = true
  }
}

resource "google_kms_crypto_key_iam_member" "s1_encrypter" {
  crypto_key_id = google_kms_crypto_key.s1.id
  role          = "roles/cloudkms.cryptoKeyEncrypterDecrypter"
  member        = "serviceAccount:${var.sa_email}"
}

output "key_ring_id" { value = google_kms_key_ring.s1.name }
output "key_id"      { value = google_kms_crypto_key.s1.name }
