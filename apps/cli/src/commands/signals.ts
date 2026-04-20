import { Command } from "commander";
import chalk from "chalk";
import ora from "ora";
import { requireToken } from "../config";
import { apiClient } from "../api";

export const signalsCommand = new Command("signals")
  .description("Manage and stream signals");

signalsCommand
  .command("tail <projectId>")
  .description("Live tail signals for a project")
  .option("-s, --source <source>", "Filter by source")
  .option("-t, --type <type>", "Filter by type")
  .action(async (projectId: string, opts) => {
    requireToken();
    console.log(chalk.hex("#B8C97A")(`ISC / signals tail — project: ${projectId}\n`));

    const { request } = apiClient();

    // Get WS token from API
    const spinner = (ora as any)("Connecting...").start();
    try {
      const data = await request<{ token: string }>(`/orgs/_/projects/${projectId}/ws-token`, {
        method: "POST",
      });

      spinner.succeed("Connected to signal stream");
      console.log(chalk.dim("Waiting for signals... (Ctrl+C to exit)\n"));

      const ws = new WebSocket(`wss://ws.isc.dev/ws?token=${data.token}`);
      let reconnectAttempts = 0;

      ws.onmessage = (ev) => {
        try {
          const signal = JSON.parse(ev.data);
          if (signal.type === "connected") return;

          const matches =
            (!opts.source || signal.source === opts.source) &&
            (!opts.type   || signal.type === opts.type);

          if (!matches) return;

          const ts = new Date(signal.ingestedAt).toISOString().split("T")[1].split(".")[0];
          console.log(
            chalk.dim(ts),
            chalk.hex("#B8C97A")(signal.source),
            chalk.hex("#2D4A10")(signal.type),
            chalk.dim(signal.id),
          );
          console.log(chalk.dim(JSON.stringify(signal.payload, null, 2)), "\n");
        } catch {}
      };

      ws.onclose = () => {
        reconnectAttempts++;
        const delay = Math.min(1000 * 2 ** reconnectAttempts, 30_000);
        console.log(chalk.yellow(`[ISC] disconnected. Reconnecting in ${delay}ms (attempt ${reconnectAttempts})...`));
      };

      ws.onerror = () => console.log(chalk.red("[ISC] WebSocket error"));

    } catch (err: any) {
      spinner.fail(chalk.red(err.message));
      process.exit(1);
    }
  });

signalsCommand
  .command("list <orgId> <projectId>")
  .description("List recent signals")
  .option("-l, --limit <n>", "Number of signals", "20")
  .action(async (orgId, projectId, opts) => {
    requireToken();
    const spinner = (ora as any)("Fetching signals...").start();
    try {
      const { request } = apiClient();
      const signals = await request<any[]>(
        `/orgs/${orgId}/projects/${projectId}/signals?limit=${opts.limit}`
      );
      spinner.stop();
      signals.forEach((s) => {
        console.log(
          chalk.hex("#B8C97A")(s.source),
          chalk.hex("#2D4A10")(s.type),
          chalk.dim(s.id),
          chalk.dim(new Date(s.ingestedAt).toLocaleString()),
        );
      });
    } catch (err: any) {
      spinner.fail(chalk.red(err.message));
      process.exit(1);
    }
  });
