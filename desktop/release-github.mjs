import {spawnSync} from 'node:child_process';
import {createReadStream} from 'node:fs';
import {readFile, stat} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const repo = 'maxmotrunich14-arch/Battle1478';
const {version} = JSON.parse(await readFile(new URL('./package.json', import.meta.url), 'utf8'));
const desktopSource = await readFile(new URL('./main.cjs', import.meta.url), 'utf8');
const badge = desktopSource.match(/buildMarker\.textContent='([^']+)'/)?.[1];
if (!badge) throw new Error('Build marker not found in desktop/main.cjs');
const tag = `v${version}`;
const dir = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '../desktop-release');
const own = process.env.GIT_EXE || 'git';
const credential = spawnSync(own, ['credential', 'fill'], {
  input: 'protocol=https\nhost=github.com\n\n', encoding: 'utf8'
});
const token = credential.stdout.split(/\r?\n/).find(line => line.startsWith('password='))?.slice(9);
if (!token) throw new Error('GitHub credential unavailable');
const headers = {
  Authorization: `Bearer ${token}`,
  Accept: 'application/vnd.github+json',
  'X-GitHub-Api-Version': '2022-11-28',
  'User-Agent': 'Battle1478-release'
};
async function api(route, options = {}) {
  const response = await fetch(`https://api.github.com/repos/${repo}${route}`, {
    ...options, headers: {...headers, ...options.headers}
  });
  if (!response.ok) throw new Error(`${options.method ?? 'GET'} ${route}: ${response.status} ${await response.text()}`);
  return response.json();
}
const existing = await fetch(`https://api.github.com/repos/${repo}/releases/tags/${tag}`, {headers});
if (existing.status !== 404) throw new Error(`Release ${tag} already exists (${existing.status}); release images are immutable.`);
const names = [`BloodArena-Setup-${version}.exe`, `BloodArena-Setup-${version}.exe.blockmap`, 'latest.yml'];
for (const name of names) await stat(path.join(dir, name));
const latest=await readFile(path.join(dir,'latest.yml'),'utf8');
if(!new RegExp(`^version: ${version.replace(/\./g,'\\.')}$`,'m').test(latest)||
  !latest.includes(`url: BloodArena-Setup-${version}.exe`)){
  throw new Error(`latest.yml does not match desktop version ${version}; rebuild the installer first`);
}
const release = await api('/releases', {
  method: 'POST',
  body: JSON.stringify({
    tag_name: tag,
    target_commitish: 'main',
    name: `Кровавая арена ${version}`,
    body: [
      `Обновление «Кровавой арены» до версии ${version}.`,
      '',
      `- В главном меню слева показана цифра **${badge}**.`,
      '- Сглажены повороты лука и перемещения противника.',
      '- Исправлено отображение следа уворота другого игрока.',
      '- В установленной предыдущей версии нажмите «Обновить игру».',
      '- Установщик для Windows x64. Уже установленную игру переустанавливать вручную не нужно.',
      '- После обновления приложение перезапустится и покажет новую цифру.',
      '',
      'Релиз публикуется только после загрузки всех файлов, чтобы обновление не увидело неполную версию.'
    ].join('\n'),
    draft: true,
    prerelease: false
  })
});
console.log(`Created draft ${tag}: ${release.html_url}`);
try {
  for (const name of names) {
    const file = path.join(dir, name);
    const {size} = await stat(file);
    const upload = await fetch(`${release.upload_url.replace('{?name,label}', '')}?name=${encodeURIComponent(name)}`, {
      method: 'POST',
      headers: {
        ...headers,
        'Content-Type': name.endsWith('.yml') ? 'application/x-yaml' : 'application/octet-stream',
        'Content-Length': String(size)
      },
      body: createReadStream(file),
      duplex: 'half'
    });
    if (!upload.ok) throw new Error(`Upload ${name}: ${upload.status} ${await upload.text()}`);
    const asset = await upload.json();
    console.log(`Uploaded ${name}: ${asset.size} bytes, state=${asset.state}`);
  }
  const draft = await api(`/releases/${release.id}`);
  if (!draft.draft || draft.assets.length !== names.length) throw new Error('Draft release is not complete');
  for (const asset of draft.assets) {
    if (asset.state !== 'uploaded' || asset.size <= 0) throw new Error(`Asset not ready: ${asset.name}`);
  }
  const done = await api(`/releases/${release.id}`, {
    method: 'PATCH',
    body: JSON.stringify({draft: false, prerelease: false, make_latest: 'true'})
  });
  if (done.draft || done.prerelease || done.assets.length !== names.length) throw new Error('Release is not published');
  for (const asset of done.assets) {
    if (asset.state !== 'uploaded' || asset.size <= 0) throw new Error(`Published asset not ready: ${asset.name}`);
  }
  console.log(`Published ${done.tag_name}: ${done.assets.map(a => a.name).join(', ')}`);
} catch (error) {
  await api(`/releases/${release.id}`, {method: 'PATCH', body: JSON.stringify({draft: true})}).catch(() => {});
  throw error;
}
