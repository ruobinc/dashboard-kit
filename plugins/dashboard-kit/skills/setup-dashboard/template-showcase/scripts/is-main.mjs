import { realpathSync } from "node:fs"
import { fileURLToPath } from "node:url"

/**
 * Whether a script was started itself, not imported: `if (isMain(import.meta.url)) …`. Node resolves links for import.meta.url
 * and not for argv[1], and Windows may spell the drive in either case; compared as they are, the script would do nothing and pass.
 */
export function isMain(url, started = process.argv[1]) {
  if (!started) return false
  const real = (path) => {
    try {
      return realpathSync.native(path)
    } catch {
      return path
    }
  }
  return real(started) === real(fileURLToPath(url))
}
