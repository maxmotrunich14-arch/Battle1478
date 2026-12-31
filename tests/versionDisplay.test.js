import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

test('Lobby shows the current desktop version',async()=>{
  const pkg=JSON.parse(await readFile(new URL('../desktop/package.json',import.meta.url),'utf8'));
  const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
  const label=html.match(/<output id="version"[^>]*>([^<]+)<\/output>/)?.[1];
  assert.ok(label?.includes(pkg.version),`version label "${label}" should contain ${pkg.version}`);
});
