import { Command } from "commander";
import { input, password } from "@inquirer/prompts";
import chalk from "chalk";
import ora from "ora";
import { writeConfig, readConfig } from "../config";

export const authCommand = new Command("auth")
  .description("Manage ISC authentication");

authCommand
  .command("login")
  .description("Authenticate with your ISC account")
  .action(async () => {
    console.log(chalk.hex("#B8C97A")("ISC / auth login\n"));

    const email = await input({ message: "Email:" });
    const pwd   = await password({ message: "Password:", mask: "*" });

    const spinner = (ora as any)("Authenticating...").start();

    try {
      const { apiUrl } = readConfig();
      const base = apiUrl ?? "https://api.isc.dev";

      const res = await fetch(`${base}/v1/auth/token`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password: pwd }),
      });

      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? "login failed");

      writeConfig({ token: body.token });
      spinner.succeed(chalk.hex("#2D4A10")(`Logged in as ${email}`));
    } catch (err: any) {
      spinner.fail(chalk.red(err.message));
      process.exit(1);
    }
  });

authCommand
  .command("logout")
  .description("Clear stored credentials")
  .action(() => {
    writeConfig({ token: undefined });
    console.log(chalk.hex("#B8C97A")("Logged out."));
  });

authCommand
  .command("whoami")
  .description("Show current authenticated user")
  .action(() => {
    const { token } = readConfig();
    if (!token) {
      console.log(chalk.red("Not authenticated."));
    } else {
      console.log(chalk.hex("#B8C97A")("Authenticated (token stored locally)"));
    }
  });
