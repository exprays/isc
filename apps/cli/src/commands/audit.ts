import { Command } from "commander";
import chalk from "chalk";
import ora from "ora";
import { requireToken } from "../config";
import { apiClient } from "../api";

export const auditCommand = new Command("audit")
  .description("Audit log management");

auditCommand
  .command("list <orgId>")
  .description("List recent audit log entries")
  .action(async (orgId: string) => {
    requireToken();
    const spinner = ora("Fetching audit log...").start();
    try {
      const { request } = apiClient();
      const entries = await request<any[]>(`/orgs/${orgId}/s1/audit`);
      spinner.stop();
      (entries ?? []).slice(0, 20).forEach((e) => {
        const ts = chalk.dim(new Date(e.created_at).toLocaleString());
        console.log(ts, chalk.hex("#B8C97A")(e.action), chalk.dim(e.resource), chalk.dim(e.hash.slice(0, 12) + "..."));
      });
    } catch (err: any) {
      spinner.fail(chalk.red(err.message));
      process.exit(1);
    }
  });

auditCommand
  .command("verify <orgId>")
  .description("Verify audit chain integrity")
  .action(async (orgId: string) => {
    requireToken();
    const spinner = ora("Verifying audit chain...").start();
    try {
      const { request } = apiClient();
      const data = await request<any>(`/orgs/${orgId}/s1/audit/verify`, { method: "POST" });
      if (data.valid) {
        spinner.succeed(chalk.hex("#B8C97A")(`Chain valid — ${data.entries} entries verified`));
      } else {
        spinner.fail(chalk.red("Chain integrity failure detected"));
        (data.results ?? []).filter((r: any) => !r.valid).forEach((r: any) => {
          console.log(chalk.red(`  ✗ entry ${r.entry_id} — hash mismatch`));
        });
        process.exit(1);
      }
    } catch (err: any) {
      spinner.fail(chalk.red(err.message));
      process.exit(1);
    }
  });
