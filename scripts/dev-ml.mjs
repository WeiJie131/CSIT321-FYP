import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const mlDir = path.join(root, "ml-service");
const isWin = process.platform === "win32";
const python = path.join(
  mlDir,
  ".venv",
  isWin ? "Scripts" : "bin",
  isWin ? "python.exe" : "python",
);

if (!existsSync(python)) {
  console.error(`ML venv not found at ${python}`);
  console.error(
    "Create it first: cd ml-service, python -m venv .venv, then pip install -r requirements.txt",
  );
  process.exit(1);
}

const child = spawn(
  python,
  [
    "-m",
    "uvicorn",
    "main:app",
    "--host",
    "0.0.0.0",
    "--port",
    "8000",
    "--reload",
  ],
  { cwd: mlDir, stdio: "inherit" },
);

child.on("exit", (code) => process.exit(code ?? 0));
for (const sig of ["SIGINT", "SIGTERM"]) {
  process.on(sig, () => child.kill());
}
