// Generates dist/wrapper (the Tizen widget) from src/tizen + config/deployment.local.json (or deployment.example.json when TVP_CONFIG_SUFFIX=example).
import { existsSync, readFileSync, writeFileSync, mkdirSync, rmSync, readdirSync, copyFileSync } from 'node:fs';
import { join } from 'node:path';

export function buildWrapper(root) {
  const name = 'deployment.' + (process.env.TVP_CONFIG_SUFFIX || 'local') + '.json';
  const cfgPath = join(root, 'config', name);
  if (!existsSync(cfgPath)) throw new Error('copy config/deployment.example.json to config/deployment.local.json and edit');
  const cfg = JSON.parse(readFileSync(cfgPath, 'utf8'));
  const out = join(root, 'dist', 'wrapper');
  const subs = {
    __ORIGIN__: cfg.origin.replace(/\/+$/, ''),
    __APP_NAME__: cfg.appName,
    __PACKAGE_ID__: cfg.packageId,
    __APP_ID__: cfg.appId,
    __TIMEOUT__: String(cfg.probeTimeoutMs),
  };

  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  const src = join(root, 'src', 'tizen');
  for (const name of readdirSync(src)) {
    if (/\.(html|xml|js|css)$/.test(name)) {
      let text = readFileSync(join(src, name), 'utf8');
      for (const [k, v] of Object.entries(subs)) text = text.split(k).join(v);
      writeFileSync(join(out, name), text);
    } else {
      copyFileSync(join(src, name), join(out, name));
    }
  }
  console.log(`OK wrapper -> ${out} (origin ${subs.__ORIGIN__})`);
}
