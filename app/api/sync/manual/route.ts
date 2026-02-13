import path from 'path';
import { spawn } from 'child_process';

export async function POST() {
  const scriptPath =
    process.env.FITBIT_SYNC_SCRIPT ||
    path.resolve(process.cwd(), '..', 'fit.py');

  const python = process.env.FITBIT_PYTHON || 'python3';

  const child = spawn(python, [scriptPath, '--run-once'], {
    cwd: path.dirname(scriptPath),
    detached: true,
    stdio: 'ignore',
    env: process.env,
  });

  child.unref();

  return Response.json({ started: true });
}
