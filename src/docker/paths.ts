import {
  CONTAINER_OUT_PATH,
  CONTAINER_CONTRACT_PATH,
} from '../constants.js';

/**
 * Convert a local file path to its container-mounted equivalent.
 * The toolkit container mounts tempDir at /out.
 */
export function toContainerPath(
  localPath: string,
  tempDir: string,
): string {
  return localPath.replace(tempDir, CONTAINER_OUT_PATH);
}

/**
 * Create Docker volume mounts for toolkit operations.
 * Always maps tempDir → /out.
 * Optionally maps contractDir → /toolkit-js/contract (when using
 * an external contract directory rather than one baked into the image).
 */
export function createVolumeMounts(
  tempDir: string,
  contractDir: string | undefined,
): Record<string, string> {
  const volumes: Record<string, string> = {
    [tempDir]: CONTAINER_OUT_PATH,
  };
  if (contractDir) {
    volumes[contractDir] = CONTAINER_CONTRACT_PATH;
  }
  return volumes;
}
