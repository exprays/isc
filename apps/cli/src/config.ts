import { homedir } from "os";
import { join } from "path";
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "fs";

const CONFIG_DIR  = join(homedir(), ".isc");
const CONFIG_FILE = join(CONFIG_DIR, "config.json");

interface CLIConfig {
  token?: string;
  apiUrl?: string;
  activeProject?: string;
}

export function readConfig(): CLIConfig {
  if (!existsSync(CONFIG_FILE)) return {};
  try {
    return JSON.parse(readFileSync(CONFIG_FILE, "utf-8"));
  } catch {
    return {};
  }
}

export function writeConfig(data: Partial<CLIConfig>) {
  mkdirSync(CONFIG_DIR, { recursive: true });
  const current = readConfig();
  writeFileSync(CONFIG_FILE, JSON.stringify({ ...current, ...data }, null, 2));
}

export function requireToken(): string {
  const { token } = readConfig();
  if (!token) {
    console.error("Not authenticated. Run: isc auth login");
    process.exit(1);
  }
  return token;
}
