import { Command } from "commander";
import chalk from "chalk";
import ora from "ora";
import { requireToken } from "../config";
import { apiClient } from "../api";

export const snapshotCommand = new Command("snapshot")
  .description("Pipeline snapshot management");

snapshotCommand
  .command("list <orgId> <projectId>")
  .description("List pipeline snapshots")
  .action(async (orgId: string, projectId: string) => {
    requireToken();
    const spinner = ora("Fetching snapshots...").start();
    try {
      const { request } = apiClient();
      const snaps = await request<any[]>(`/orgs/${orgId}/projects/${projectId}/snapshots`);
      spinner.stop();
      (snaps ?? []).forEach((s) => {
        console.log(
          chalk.hex("#B8C97A")(s.pipeline_id?.slice(-8)),
          chalk.dim(s.range),
          chalk.white(s.signal_count + " signals"),
          chalk.dim(new Date(s.created_at).toLocaleString()),
        );
      });
    } catch (err: any) {
      spinner.fail(chalk.red(err.message));
      process.exit(1);
    }
  });

snapshotCommand
  .command("trigger <orgId> <projectId> <pipelineId>")
  .description("Trigger an immediate snapshot")
  .option("-r, --range <24h|7d>", "Snapshot range", "24h")
  .action(async (orgId, projectId, pipelineId, opts) => {
    requireToken();
    const spinner = ora("Triggering snapshot...").start();
    try {
      await fetch(`${process.env.ISC_CRON_URL ?? "http://localhost:8085"}/v1/cron-jobs`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "cli-snapshot", pattern: "@once",
          target_type: "snapshot", target_id: pipelineId,
          project_id: projectId, org_id: orgId, range: opts.range,
        }),
      });
      spinner.succeed(chalk.hex("#B8C97A")(`Snapshot triggered for pipeline ${pipelineId}`));
    } catch (err: any) {
      spinner.fail(chalk.red(err.message));
      process.exit(1);
    }
  });
