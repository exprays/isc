import { Command } from "commander";
import chalk from "chalk";
import ora from "ora";
import { requireToken } from "../config";
import { apiClient } from "../api";

export const billingCommand = new Command("billing")
  .description("Usage and billing for S1 orgs");

billingCommand
  .command("usage <orgId>")
  .description("Show current period usage")
  .option("-p, --period <YYYY-MM>", "Billing period")
  .action(async (orgId: string, opts) => {
    requireToken();
    const spinner = ora("Fetching usage...").start();
    try {
      const { request } = apiClient();
      const period = opts.period ? `?period=${opts.period}` : "";
      const data = await request<any>(`/orgs/${orgId}/s1/usage${period}`);
      spinner.stop();

      console.log(chalk.hex("#B8C97A")("\nS1 Usage\n"));
      console.log(chalk.dim("signals_ingested  "), chalk.white(data.signals_ingested?.toLocaleString()));
      console.log(chalk.dim("connectors_active "), chalk.white(data.connectors_active));
      console.log(chalk.dim("pipeline_runs     "), chalk.white(data.pipeline_runs?.toLocaleString()));
      console.log(chalk.dim("amount            "), chalk.white(`₹${(data.computed_amount_paise / 100).toFixed(2)}`));
      console.log(chalk.dim("status            "), chalk.white(data.status ?? "pending"));
    } catch (err: any) {
      spinner.fail(chalk.red(err.message));
      process.exit(1);
    }
  });

billingCommand
  .command("snapshot <orgId>")
  .description("Trigger a manual usage snapshot")
  .action(async (orgId: string) => {
    requireToken();
    const spinner = ora("Snapshotting usage...").start();
    try {
      const { request } = apiClient();
      const data = await request<any>(`/orgs/${orgId}/s1/usage/snapshot`, { method: "POST" });
      spinner.succeed(chalk.hex("#B8C97A")(
        `Snapshot complete — ₹${(data.amount_paise / 100).toFixed(2)} for ${data.period}`
      ));
    } catch (err: any) {
      spinner.fail(chalk.red(err.message));
      process.exit(1);
    }
  });
