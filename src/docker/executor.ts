import { spawn } from 'node:child_process';
import * as log from '../log.js';
import type { CommandResult, ResolvedConfig } from '../types.js';

export interface DockerRunOptions {
  /** Volume mounts: { hostPath: containerPath } */
  readonly volumes?: Record<string, string>;
  /** Docker network mode */
  readonly network?: string;
  /** Extra environment variables */
  readonly env?: Record<string, string>;
}

/**
 * Check that Docker is available and running.
 * Throws with a clear message if not.
 */
export async function checkDocker(): Promise<void> {
  const result = await exec(['docker', 'info'], {});
  if (result.exitCode !== 0) {
    throw new Error(
      'Docker is not running. Midkit requires Docker to execute toolkit commands.\n' +
        'Install Docker: https://docs.docker.com/get-docker/',
    );
  }
}

/**
 * Run a toolkit command inside the Docker container.
 */
export async function runToolkit(
  config: ResolvedConfig,
  command: string[],
  options: DockerRunOptions = {},
): Promise<CommandResult> {
  const args = buildDockerArgs(config, command, options);
  log.debug(`docker ${args.join(' ')}`);
  return exec(['docker', ...args], {});
}

function buildDockerArgs(
  config: ResolvedConfig,
  command: string[],
  options: DockerRunOptions,
): string[] {
  const args: string[] = ['run', '--rm'];

  // Network mode
  if (options.network) {
    args.push('--network', options.network);
  } else if (config.dockerNodeContainer) {
    args.push('--network', `container:${config.dockerNodeContainer}`);
  }

  // Environment variables
  if (!config.dockerNodeContainer && config.nodeUrl) {
    args.push('-e', `NODE_URL=${config.nodeUrl}`);
  }
  args.push('-e', 'RUST_BACKTRACE=1');
  args.push('-e', 'RUST_LOG=warn');
  args.push('-e', `RESTORE_OWNER=${process.getuid?.() ?? 1000}:${process.getgid?.() ?? 1000}`);

  if (options.env) {
    for (const [key, value] of Object.entries(options.env)) {
      args.push('-e', `${key}=${value}`);
    }
  }

  // Volume mounts
  if (options.volumes) {
    for (const [host, container] of Object.entries(options.volumes)) {
      args.push('-v', `${host}:${container}`);
    }
  }

  // Image + command
  args.push(config.image);
  args.push(...command);

  return args;
}

function exec(
  argv: string[],
  _options: Record<string, unknown>,
): Promise<CommandResult> {
  return new Promise((resolve, reject) => {
    const [cmd, ...args] = argv;
    if (!cmd) {
      reject(new Error('No command provided'));
      return;
    }

    const proc = spawn(cmd, args, { stdio: ['pipe', 'pipe', 'pipe'] });
    let stdout = '';
    let stderr = '';

    proc.stdout.on('data', (data: Buffer) => {
      stdout += data.toString();
    });

    proc.stderr.on('data', (data: Buffer) => {
      stderr += data.toString();
    });

    proc.on('error', (err: Error) => {
      reject(err);
    });

    proc.on('close', (code: number | null) => {
      resolve({
        stdout: stdout.trim(),
        stderr: stderr.trim(),
        exitCode: code ?? 1,
      });
    });
  });
}
