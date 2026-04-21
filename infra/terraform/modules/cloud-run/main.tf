variable "name"            { type = string }
variable "image"           { type = string }
variable "region"          { type = string }
variable "project"         { type = string }
variable "service_account" { type = string }
variable "min_instances"   { type = number  default = 0 }
variable "max_instances"   { type = number  default = 10 }
variable "labels"          { type = map(string) default = {} }
variable "env_vars"        { type = map(string) default = {} }

resource "google_cloud_run_v2_service" "svc" {
  name     = var.name
  location = var.region
  project  = var.project
  labels   = var.labels

  template {
    service_account = var.service_account

    scaling {
      min_instance_count = var.min_instances
      max_instance_count = var.max_instances
    }

    containers {
      image = var.image

      dynamic "env" {
        for_each = var.env_vars
        content {
          name  = env.key
          value = env.value
        }
      }

      resources {
        limits = { cpu = "2", memory = "1Gi" }
      }
    }
  }
}

resource "google_cloud_run_v2_service_iam_member" "public" {
  project  = var.project
  location = var.region
  name     = google_cloud_run_v2_service.svc.name
  role     = "roles/run.invoker"
  member   = "allUsers"
}

output "url" { value = google_cloud_run_v2_service.svc.uri }
