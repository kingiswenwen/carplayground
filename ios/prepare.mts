import {execFileSync} from 'node:child_process';
import {lstat, mkdtemp, readFile, readdir, rename, rm} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const ios = path.dirname(fileURLToPath(import.meta.url));
const root = path.dirname(ios);
const output = path.join(ios, 'Site');
const temp = await mkdtemp(path.join(ios, '.build-site-'));
const next = path.join(temp, 'dist');
const previous = path.join(temp, 'previous');
let preserve = false;

try {
  // A separate outDir keeps active browser previews and review builds intact.
  const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  execFileSync(npm, ['run', 'build', '--', '--outDir', next], {cwd: root, stdio: 'inherit'});
  const index = await readFile(path.join(next,'index.html'), 'utf8');
  if (!/src="\.\/assets\/[^"]+\.js"/.test(index)) throw new Error('Expected a local web build');
  const assets = await readdir(path.join(next, 'assets', 'valley'));
  for (const model of ['pickup','transit','harbour','island-cars']) {
    if(!assets.some(name=>name.startsWith(model+'-')&&name.endsWith('.glb'))) throw new Error('Missing 3D assembly: '+model);
  }
  for (const name of await readdir(next)) {
    if (!['assets','media','index.html'].includes(name)) await rm(path.join(next,name), {force:true,recursive:true});
  }
  execFileSync('python3', ['ios/site-version.py', next, '--stamp'], {cwd: root, stdio: 'inherit'});
  const old = await lstat(output).catch((e: NodeJS.ErrnoException) => {
    if (e.code !== 'ENOENT') throw e;
    return undefined;
  });
  if (old && !old.isDirectory()) throw new Error('ios/Site must be a regular build directory');
  if (old) await rename(output, previous);
  try {
    await rename(next, output);
  } catch (e) {
    if (old) {
      preserve = true;
      await rename(previous, output);
      preserve = false;
    }
    throw e;
  }
  console.log('iPhone 与 iPad 的三维小镇离线资源已准备好。');
} finally {
  // A failed rollback must leave the previous payload available for recovery.
  if (preserve) console.warn('Previous offline build retained at', previous);
  else await rm(temp, {force: true, recursive: true});
}
