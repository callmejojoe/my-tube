// Finds, downloads and updates the programs the app needs.
//
// There are two sources:
//   app    - copies the app downloads into userData/bin
//   system - whatever is installed on the computer (yt-dlp is pip-installed if missing)
import { app, net } from 'electron';
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createReadStream, createWriteStream, existsSync } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { pipeline } from 'node:stream/promises';
import { createGunzip } from 'node:zlib';
import { promisify } from 'node:util';
import { unzipSync } from 'fflate';

const run = promisify(execFile);

const YTDLP_URL = 'https://github.com/yt-dlp/yt-dlp/releases/latest/download';
const FFMPEG_URL = 'https://github.com/eugeneware/ffmpeg-static/releases/download/b6.1.1';
const DENO_URL = 'https://github.com/denoland/deno/releases/download/v2.9.10';

// What to download for each platform. ffmpeg, ffprobe and Deno are pinned, so
// their SHA-256 is listed here. yt-dlp changes often, so its hash is read from
// the release itself.
const PLATFORMS = {
  'linux-x64': {
    ytdlp: 'yt-dlp_linux',
    ffmpeg: 'bfe8a8fc511530457b528c48d77b5737527b504a3797a9bc4866aeca69c2dffa',
    ffprobe: '25d9b6ccb05e3d9de9e04e31e2506d8dd7f9f0418981965ac6df12e8d3afd067',
    denoTarget: 'x86_64-unknown-linux-gnu',
    deno: '8ce63c0f2940d01c56d01c24669876398f2308ace98791f0648e882e09cb2b63',
  },
  'win32-x64': {
    ytdlp: 'yt-dlp.exe',
    ffmpeg: '8883a3dffbd0a16cf4ef95206ea05283f78908dbfb118f73c83f4951dcc06d77',
    ffprobe: 'f309e6223ad89d2fe54bccd420a7709b66fd27540674e92309578ed491a43c8d',
    denoTarget: 'x86_64-pc-windows-msvc',
    deno: 'a450f28de01bcad49005eb4a1963883e871c19a0a1f642292882e5d079f3482d',
  },
  'darwin-x64': {
    ytdlp: 'yt-dlp_macos',
    ffmpeg: '929b375c1182d956c51f7ac25e0b2b0411fb01f6f407aa15c9758efeb4242106',
    ffprobe: 'd4da574d6e2e197bd259b47d69cf262df9e312af24ad960444f6d806d3d4c186',
    denoTarget: 'x86_64-apple-darwin',
    deno: '23cf3f22b41bed39eb3b417f75420125241a6813f82d2e13c582b3d7da54f26c',
  },
  'darwin-arm64': {
    ytdlp: 'yt-dlp_macos',
    ffmpeg: '8923876afa8db5585022d7860ec7e589af192f441c56793971276d450ed3bbfa',
    ffprobe: 'd986a8ec7b030899fe66a8a288ed809a3543338705a3ce178cfb85869c5d80be',
    denoTarget: 'aarch64-apple-darwin',
    deno: 'ca251cc3a3e5372d6e3e45fe897f618b85b810996d23397d5c07c2581e7d0b85',
  },
};

const platformKey = `${process.platform}-${process.arch}`;
const exe = process.platform === 'win32' ? '.exe' : '';

const getBinDir = () => path.join(app.getPath('userData'), 'bin');

export const getToolPaths = () => {
  const dir = getBinDir();
  return {
    ytdlp: path.join(dir, `yt-dlp${exe}`),
    ffmpeg: path.join(dir, `ffmpeg${exe}`),
    ffprobe: path.join(dir, `ffprobe${exe}`),
    deno: path.join(dir, `deno${exe}`),
  };
};

// Apps opened from Finder don't get the shell's PATH, so add the usual
// Homebrew and pip locations for system tools on macOS.
export const systemEnv = () => {
  if (process.platform !== 'darwin') return process.env;
  return {
    ...process.env,
    PATH: [process.env.PATH, '/opt/homebrew/bin', '/usr/local/bin'].filter(Boolean).join(path.delimiter),
  };
};

// First line of the program's version output, or null if it doesn't run
const probe = async (cmd, args, env) => {
  try {
    const { stdout } = await run(cmd, args, { env, timeout: 60000 });
    return stdout.split('\n')[0].trim();
  } catch {
    return null;
  }
};

/* ---------- System tools ---------- */

const PYTHONS = ['python3', 'python'];

const findSystemYtDlp = async () => {
  const env = systemEnv();
  const version = await probe('yt-dlp', ['--version'], env);
  if (version) return { cmd: 'yt-dlp', prefix: [], version };
  // pip can install it somewhere that isn't on PATH
  for (const python of PYTHONS) {
    const moduleVersion = await probe(python, ['-m', 'yt_dlp', '--version'], env);
    if (moduleVersion) return { cmd: python, prefix: ['-m', 'yt_dlp'], version: moduleVersion };
  }
  return null;
};

const findPip = async () => {
  for (const python of PYTHONS) {
    if (await probe(python, ['-m', 'pip', '--version'], systemEnv())) return python;
  }
  return null;
};

// The original install method: use the system yt-dlp, else install it with pip
const ensureSystemYtDlp = async () => {
  const found = await findSystemYtDlp();
  if (found) return found;

  const python = await findPip();
  if (!python) return null;

  const install = ['-m', 'pip', 'install', 'yt-dlp', '-q'];
  try {
    await run(python, [...install, '--break-system-packages'], { env: systemEnv() });
  } catch (error) {
    // Older pip (e.g. Ubuntu 22.04) doesn't know that flag
    if (!String(error.stderr).includes('no such option')) return null;
    try {
      await run(python, install, { env: systemEnv() });
    } catch {
      return null;
    }
  }
  return findSystemYtDlp();
};

/* ---------- Which source to use ---------- */

const isAppReady = () => Object.values(getToolPaths()).every((file) => existsSync(file));

const appCommand = () => {
  const paths = getToolPaths();
  return {
    source: 'app',
    cmd: paths.ytdlp,
    prefix: [
      '--ignore-config',
      '--ffmpeg-location', getBinDir(),
      '--js-runtimes', `deno:${paths.deno}`,
    ],
    env: process.env,
  };
};

const systemCommand = (found) => found && {
  source: 'system',
  cmd: found.cmd,
  prefix: found.prefix,
  env: systemEnv(),
};

// Returns how to run yt-dlp, or null if neither source works. The preferred
// source comes first and the other one is the fallback.
export const resolveTools = async (preferred) => {
  if (preferred === 'system') {
    return systemCommand(await ensureSystemYtDlp()) || (isAppReady() ? appCommand() : null);
  }
  // Falling back never pip-installs: that only happens if System is chosen
  if (isAppReady()) return appCommand();
  return systemCommand(await findSystemYtDlp()) || null;
};

export const getToolStatus = async (preferred) => {
  const paths = getToolPaths();
  const tools = Object.fromEntries(Object.entries(paths).map(([name, file]) => [name, existsSync(file)]));
  const appReady = Object.values(tools).every(Boolean);

  const env = systemEnv();
  const [found, ffmpeg, ffprobe, deno, appVersion] = await Promise.all([
    findSystemYtDlp(),
    probe('ffmpeg', ['-version'], env),
    probe('ffprobe', ['-version'], env),
    probe('deno', ['--version'], env),
    tools.ytdlp ? probe(paths.ytdlp, ['--version']) : null,
  ]);
  const installable = !found && !!(await findPip());

  const systemUsable = !!found || (preferred === 'system' && installable);
  let active = null;
  if (preferred === 'system') active = systemUsable ? 'system' : appReady ? 'app' : null;
  else active = appReady ? 'app' : systemUsable ? 'system' : null;

  return {
    active,
    supported: platformKey in PLATFORMS,
    app: { ready: appReady, tools, version: appVersion },
    system: {
      tools: { ytdlp: !!found, ffmpeg: !!ffmpeg, ffprobe: !!ffprobe, deno: !!deno },
      version: found?.version || null,
      installable,
    },
  };
};

/* ---------- Downloading the app's tools ---------- */

const STALL_TIMEOUT = 30000;

// Saves url to file and returns the SHA-256 of what was received
const download = async (url, file, onPercent) => {
  const controller = new AbortController();
  let timer;
  const restartTimer = () => {
    clearTimeout(timer);
    timer = setTimeout(() => controller.abort(), STALL_TIMEOUT);
  };

  restartTimer();
  try {
    const response = await net.fetch(url, { signal: controller.signal });
    if (!response.ok) throw new Error(`Server answered ${response.status} for ${url}`);

    const total = Number(response.headers.get('content-length')) || 0;
    const hash = createHash('sha256');
    let received = 0;
    let lastPercent = -1;

    await pipeline(async function* () {
      for await (const chunk of response.body) {
        restartTimer();
        hash.update(chunk);
        received += chunk.length;
        const percent = total ? Math.min(100, Math.floor((received / total) * 100)) : 0;
        if (percent !== lastPercent) {
          lastPercent = percent;
          onPercent(percent);
        }
        yield chunk;
      }
    }, createWriteStream(file));

    return hash.digest('hex');
  } finally {
    clearTimeout(timer);
  }
};

const latestYtDlpHash = async (filename) => {
  const response = await net.fetch(`${YTDLP_URL}/SHA2-256SUMS`, { signal: AbortSignal.timeout(STALL_TIMEOUT) });
  if (!response.ok) throw new Error(`Could not get yt-dlp checksums (${response.status})`);
  const line = (await response.text()).split('\n').find((l) => l.trim().split(/\s+/)[1] === filename);
  if (!line) throw new Error(`No checksum listed for ${filename}`);
  return line.trim().split(/\s+/)[0];
};

const describeTool = async (name) => {
  const spec = PLATFORMS[platformKey];
  if (name === 'ytdlp') {
    return { url: `${YTDLP_URL}/${spec.ytdlp}`, sha256: await latestYtDlpHash(spec.ytdlp) };
  }
  if (name === 'deno') {
    return { url: `${DENO_URL}/deno-${spec.denoTarget}.zip`, sha256: spec.deno, unpack: 'zip' };
  }
  return { url: `${FFMPEG_URL}/${name}-${platformKey}.gz`, sha256: spec[name], unpack: 'gzip' };
};

// The tool only appears at its final path once it is complete and verified
const installTool = async (name, target, onPercent) => {
  const { url, sha256, unpack } = await describeTool(name);
  const part = `${target}.part`;
  const unpacked = `${target}.unpacked.part`;
  try {
    if ((await download(url, part, onPercent)) !== sha256) {
      throw new Error(`The download of ${name} is corrupted (checksum mismatch)`);
    }

    let ready = part;
    if (unpack === 'gzip') {
      await pipeline(createReadStream(part), createGunzip(), createWriteStream(unpacked));
      ready = unpacked;
    } else if (unpack === 'zip') {
      const content = unzipSync(await fs.readFile(part))[path.basename(target)];
      if (!content) throw new Error(`${name} archive did not contain ${path.basename(target)}`);
      await fs.writeFile(unpacked, content);
      ready = unpacked;
    }

    await fs.chmod(ready, 0o755);
    await fs.rename(ready, target);
  } finally {
    await Promise.all([fs.rm(part, { force: true }), fs.rm(unpacked, { force: true })]);
  }
};

let installing = null;

// Downloads whatever is missing. Calling it again while it runs joins that run.
export const installTools = (onProgress) => {
  installing ??= (async () => {
    if (!(platformKey in PLATFORMS)) {
      return { error: `There are no app tools for ${platformKey}. Use System tools instead.` };
    }
    try {
      await fs.mkdir(getBinDir(), { recursive: true });
      const missing = Object.entries(getToolPaths()).filter(([, file]) => !existsSync(file));
      for (const [index, [name, target]] of missing.entries()) {
        const report = (percent) => onProgress({ name, index: index + 1, total: missing.length, percent });
        report(0);
        await installTool(name, target, report);
      }
      return { ok: true };
    } catch (error) {
      console.error('[tools] Install failed:', error);
      return { error: `Download failed. Check your internet connection and try again. (${error.message})` };
    } finally {
      installing = null;
    }
  })();
  return installing;
};

export const updateYtDlp = async () => {
  try {
    const { stdout } = await run(getToolPaths().ytdlp, ['--ignore-config', '-U'], { timeout: 300000 });
    return { message: stdout.trim().split('\n').pop() };
  } catch (error) {
    return { error: `Update failed: ${String(error.stderr || error.message).trim()}` };
  }
};
