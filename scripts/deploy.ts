/**
 * Publica na Cloudflare usando as credenciais do arquivo .env
 * (CLOUDFLARE_API_TOKEN e CLOUDFLARE_ACCOUNT_ID). Uso: npm run deploy
 */
import { existsSync } from "node:fs";
import { spawnSync } from "node:child_process";

if (existsSync(".env")) process.loadEnvFile(".env");
for (const k of ["CLOUDFLARE_API_TOKEN", "CLOUDFLARE_ACCOUNT_ID"]) {
  if (!process.env[k]) {
    console.error(`✗ ${k} não definido. Copie .env.example para .env e preencha as credenciais da Cloudflare.`);
    process.exit(1);
  }
}
const args = ["wrangler", "deploy", ...process.argv.slice(2)];
const r = spawnSync("npx", args, { stdio: "inherit", shell: process.platform === "win32", env: process.env });
process.exit(r.status ?? 1);
