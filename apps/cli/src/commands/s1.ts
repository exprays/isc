import { Command } from "commander";
import chalk from "chalk";
import ora from "ora";
import { requireToken } from "../config";
import { apiClient } from "../api";

export const s1Command = new Command("s1")
  .description("S1 enterprise cluster management");

s1Command
  .command("status <orgId>")
  .description("Show S1 cluster status and services")
  .action(async (orgId: string) => {
    requireToken();
    const spinner = ora("Fetching cluster status...").start();
    try {
      const { request } = apiClient();
      const data = await request<any>(`/orgs/${orgId}/s1/cluster`);
      spinner.stop();
      console.log(chalk.hex("#B8C97A")("\nS1 Cluster\n"));
      console.log(chalk.dim("status  "), statusColor(data.status), data.status);
      console.log(chalk.dim("region  "), chalk.white(data.region));
      if (data.provisioned_at) {
        console.log(chalk.dim("since   "), chalk.white(new Date(data.provisioned_at).toLocaleString()));
      }
      if (data.cloud_run_services) {
        console.log(chalk.dim("\nServices:"));
        Object.entries(data.cloud_run_services).forEach(([k, v]) => {
          console.log(chalk.dim(`  ${k}`), chalk.cyan(String(v)));
        });
      }
    } catch (err: any) {
      spinner.fail(chalk.red(err.message));
      process.exit(1);
    }
  });

s1Command
  .command("provision <orgId>")
  .description("Provision a dedicated S1 cluster (streams Terraform output)")
  .action(async (orgId: string) => {
    requireToken();
    console.log(chalk.hex("#B8C97A")("ISC S1 / provision\n"));

    const { request } = apiClient();
    const apiUrl = (await import("../config")).readConfig().apiUrl ?? "https://api.isc.dev";
    const token  = (await import("../config")).readConfig().token;

    const res = await fetch(`${apiUrl}/v1/orgs/${orgId}/s1/provision`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!res.body) {
      console.error(chalk.red("No stream from server"));
      process.exit(1);
    }

    const reader  = res.body.getReader();
    const decoder = new TextDecoder();
    let   buffer  = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n\n");
      buffer = lines.pop() ?? "";

      for (const chunk of lines) {
        const line = chunk.replace(/^data: /, "").trim();
        if (!line) continue;
        try {
          const entry = JSON.parse(line);
          const lvl   = entry.level ?? "info";
          const ts    = chalk.dim(entry.ts?.split("T")[1]?.slice(0, 8) ?? "");
          const msg   = entry.msg ?? "";
          const color = lvl === "error" || lvl === "fatal" ? chalk.red
                      : lvl === "warn"                     ? chalk.yellow
                      : lvl === "success"                  ? chalk.hex("#B8C97A")
                      : chalk.white;
          console.log(ts, color(`[${lvl}]`), msg);
        } catch {}
      }
    }
  });

s1Command
  .command("compliance <orgId>")
  .description("Run dynamic compliance checklist")
  .action(async (orgId: string) => {
    requireToken();
    const spinner = ora("Running compliance checks...").start();
    try {
      const { request } = apiClient();
      const data = await request<any>(`/orgs/${orgId}/s1/compliance`);
      spinner.stop();

      const overallColor = data.overall === "pass" ? chalk.hex("#B8C97A")
                         : data.overall === "fail"  ? chalk.red
                         : chalk.yellow;
      console.log(`\nCompliance: ${overallColor(data.overall.toUpperCase())}\n`);

      (data.checks ?? []).forEach((c: any) => {
        const icon = c.status === "pass" ? "✓" : c.status === "fail" ? "✗" : "?";
        const color = c.status === "pass" ? chalk.hex("#B8C97A")
                    : c.status === "fail"  ? chalk.red : chalk.yellow;
        console.log(color(`  ${icon} ${c.label}`), chalk.dim(`— ${c.detail}`));
      });
    } catch (err: any) {
      spinner.fail(chalk.red(err.message));
      process.exit(1);
    }
  });

function statusColor(s: string) {
  return s === "ACTIVE"       ? chalk.hex("#B8C97A")
       : s === "PROVISIONING" ? chalk.yellow
       : s === "FAILED"       ? chalk.red
       : chalk.gray;
}
