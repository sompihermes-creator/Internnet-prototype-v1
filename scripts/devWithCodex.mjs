import { spawn } from 'node:child_process';

const children = [];

function run(name, command, args, options = {}) {
  const child = spawn(command, args, {
    stdio: 'inherit',
    shell: false,
    ...options,
  });
  children.push(child);
  child.on('exit', (code, signal) => {
    if (signal) console.log(`[${name}] exited with signal ${signal}`);
    else console.log(`[${name}] exited with code ${code}`);
    shutdown(child, code || 0);
  });
  return child;
}

function shutdown(exitingChild, code = 0) {
  for (const child of children) {
    if (child !== exitingChild && !child.killed) child.kill('SIGTERM');
  }
  setTimeout(() => process.exit(code), 250);
}

process.on('SIGINT', () => shutdown(undefined, 130));
process.on('SIGTERM', () => shutdown(undefined, 143));

run('codex-bridge', process.execPath, ['scripts/codexBridge.mjs']);
run('vite', process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1']);
