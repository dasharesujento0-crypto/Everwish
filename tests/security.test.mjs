// Runs the SQL in a throwaway in-memory Postgres and checks the security rules.
import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import assert from 'node:assert';

const sql = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');
const db = new PGlite();
await db.exec(`
  create role anon; create role authenticated;
  create schema auth; create table auth.users (id uuid primary key);
  create function auth.uid() returns uuid language sql as $$ select null::uuid $$;
  grant usage on schema public, auth to anon, authenticated;
  alter default privileges in schema public grant all on tables to anon, authenticated;
  alter default privileges in schema public grant execute on functions to anon, authenticated;
`);
let passed = 0;
const test = async (name, fn) => { await fn(); passed++; console.log('  ok  ' + name); };
const q = async (text, params) => (await db.query(text, params)).rows;
const visitor = async (ip = '1.1.1.1') => db.exec(`reset role; set request.headers = '{"x-forwarded-for":"${ip}"}'; set role anon;`);
const setUnlock = async (when) => { await db.exec('reset role'); await db.query('update app_settings set unlock_at = $1', [when]); await visitor(); };
const tree = { display_name: 'Ana', message: 'Hi', lights: 'warm', paper: 'kraft', ground: 'moss', leaves: 'blossom', butterflies: true, sky: 'midnight', topper: 'year', fireworks: true, snow: true, accepts_wishes: true };
const wish = (msg, name = 'Ben', trap = '') => db.query(`select submit_wish('ana',$1,$2,'tag',$3)`, [name, msg, trap]);

await test('reset.sql removes the first version so the new schema installs', async () => {
  await db.exec(sql('./schema_v1.fixture.sql'));
  await db.exec(sql('../supabase/reset.sql'));
  await db.exec(sql('../supabase/schema.sql'));
});
let key;
await test('anyone can create a tree and gets a secret key; names are unique', async () => {
  await visitor();
  key = (await q(`select create_tree('ana',$1) k`, [tree]))[0].k;
  assert.equal(key.length, 64); // before update.sql
  await assert.rejects(db.query(`select create_tree('ana',$1)`, [tree]), /slug_taken/);
});
await test('the browser cannot read or write any table', async () => {
  for (const t of ['app_settings', 'trees', 'wishes', 'supporters', 'rate_events'])
    await assert.rejects(db.query(`select * from ${t}`), /permission denied/);
  await assert.rejects(db.query(`update app_settings set unlock_at = now()`), /permission denied/);
  await assert.rejects(db.query(`select owner_tree_id('ana','x')`), /permission denied/);
});
await test('public sees names only, and the key fingerprint is never sent', async () => {
  await setUnlock('2999-01-01'); await wish('top secret');
  const out = JSON.stringify([await q(`select * from list_ornaments('ana')`), await q(`select get_tree('ana')`)]);
  assert.ok(out.includes('Ben') && !out.includes('secret') && !out.includes('key_hash'));
});
await test('before the unlock time even the owner gets no text', async () => {
  const rows = await q(`select * from owner_wishes('ana',$1)`, [key]);
  assert.equal(rows.length, 1); assert.equal(rows[0].message, null);
});
await test('a wrong key gets nothing and changes nothing', async () => {
  await assert.rejects(db.query(`select * from owner_wishes('ana','wrong')`), /bad_key/);
  await assert.rejects(db.query(`select owner_delete_tree('ana','wrong')`), /bad_key/);
  await assert.rejects(db.query(`select owner_update_tree('ana','wrong',$1)`, [tree]), /bad_key/);
});
await test('after the unlock time the owner reads; visitors still cannot', async () => {
  await setUnlock('2000-01-01');
  assert.equal((await q(`select * from owner_wishes('ana',$1)`, [key]))[0].message, 'top secret');
  assert.ok(!JSON.stringify(await q(`select * from list_ornaments('ana')`)).includes('secret'));
});
await test('bot trap, duplicates, length and rate limit', async () => {
  await visitor('2.2.2.2'); await wish('bot', 'B', 'filled');
  assert.equal((await q(`select * from list_ornaments('ana')`)).length, 1);
  await assert.rejects(wish('top secret'), /duplicate/);
  await assert.rejects(wish('x'.repeat(501)), /invalid/);
  for (let i = 0; i < 15; i++) await wish('n' + i);
  await assert.rejects(wish('one more'), /rate_limited/);
});
await test('every gift kind is accepted and others are refused', async () => {
  await visitor('9.9.9.9');
  for (const kind of ['ribbon', 'scarf', 'flower', 'present', 'cookie', 'money'])
    await db.query(`select submit_wish('ana','Kim',$1,$2,'')`, ['gift ' + kind, kind]);
  await assert.rejects(db.query(`select submit_wish('ana','Kim','x','car','')`), /check constraint/);
  await db.exec(`reset role; delete from wishes where author_name = 'Kim'; set role anon;`);
});
await test('owner can customize, close, delete a wish and delete the tree', async () => {
  await visitor('3.3.3.3');
  await db.query(`select owner_update_tree('ana',$1,$2)`, [key, { ...tree, ground: 'snow', accepts_wishes: false }]);
  assert.equal((await q(`select get_tree('ana') t`))[0].t.ground, 'snow');
  await assert.rejects(wish('late'), /closed/);
  const [first] = await q(`select * from owner_wishes('ana',$1)`, [key]);
  await db.query(`select owner_delete_wish('ana',$1,$2)`, [key, first.id]);
  assert.equal((await q(`select * from list_ornaments('ana')`)).length, 15);
  await db.query(`select owner_delete_tree('ana',$1)`, [key]);
  assert.equal((await q(`select get_tree('ana') t`))[0].t, null);
});
const treat = { name: 'Lia', message: 'good luck', treat: 'coffee', amount: 90, method: 'gcash', reference: 'REF12345', is_public: true };
const send = (over = {}) => q('select submit_support($1) c', [{ ...treat, ...over }]).then((r) => r[0].c);
await test('a treat stays hidden until the creator confirms it', async () => {
  await visitor('4.4.4.4');
  const claim = await send();
  assert.equal((await q('select * from list_supporters()')).length, 0);
  assert.equal((await q('select support_status($1) s', [claim]))[0].s.approved, false);
  await assert.rejects(db.query('update supporters set approved = true'), /permission denied/);
  await db.exec(`reset role; update supporters set approved = true, reply = 'salamat';`); await visitor('4.4.4.4');
  const wall = await q('select * from list_supporters()');
  assert.equal(wall.length, 1);
  assert.ok(!JSON.stringify(wall).includes('REF12345') && !('amount' in wall[0]));
  assert.equal((await q('select support_status($1) s', [claim]))[0].s.approved, true);
});
await test('private treats, the approved flag, bad input, bot trap and rate limit', async () => {
  await visitor('5.5.5.5');
  await send({ name: 'Quiet', is_public: false, approved: true });
  await db.exec(`reset role;`);
  assert.equal((await q(`select approved from supporters where name = 'Quiet'`))[0].approved, false);
  await db.exec(`update supporters set approved = true`); await visitor('6.6.6.6');
  assert.ok(!JSON.stringify(await q('select * from list_supporters()')).includes('Quiet'));
  await assert.rejects(send({ reference: '1' }), /check constraint/);
  await assert.rejects(send({ amount: 0 }), /check constraint/);
  await send({ name: 'Bot', trap: 'x' });
  await db.exec('reset role'); assert.equal((await q(`select count(*)::int n from supporters where name = 'Bot'`))[0].n, 0); await visitor('7.7.7.7');
  for (let i = 0; i < 5; i++) await send();
  await assert.rejects(send(), /rate_limited/);
});
await test('update.sql installs twice and keeps data; old long keys still work', async () => {
  await visitor('8.8.8.1');
  const oldKey = (await q(`select create_tree('old-tree',$1) k`, [tree]))[0].k;
  await db.exec('reset role'); await db.exec(sql('../supabase/update.sql')); await db.exec(sql('../supabase/update.sql'));
  await visitor('8.8.8.2');
  assert.equal((await q('select open_tree($1) s', [oldKey]))[0].s, 'old-tree');
});
let code;
await test('new trees get a short access code that finds the tree', async () => {
  await visitor('8.8.8.3');
  code = (await q(`select create_tree('cara',$1) k`, [tree]))[0].k;
  assert.match(code, /^[A-HJ-NP-Z2-9]{12}$/);
  assert.equal((await q('select open_tree($1) s', [code]))[0].s, 'cara');
  assert.equal((await q(`select open_tree('AAAAAAAAAAAA') s`))[0].s, null);
  assert.equal((await q(`select * from owner_wishes('cara',$1)`, [code])).length, 0);
});
await test('guessing codes is rate limited', async () => {
  await visitor('8.8.8.4');
  for (let i = 0; i < 30; i++) await q(`select open_tree('nope') s`);
  await assert.rejects(q(`select open_tree('nope')`), /rate_limited/);
});
await test('only the owner can set the preview picture, and it must be a JPEG', async () => {
  await visitor('8.8.8.5');
  await assert.rejects(q(`select save_preview('cara','wrong','/9j/AAAA')`), /bad_key/);
  await assert.rejects(q(`select save_preview('cara',$1,'<svg>')`, [code]), /invalid/);
  await q(`select save_preview('cara',$1,'/9j/AAAA')`, [code]);
  assert.equal((await q(`select get_preview('cara') p`))[0].p, '/9j/AAAA');
  await assert.rejects(q('select * from tree_previews'), /permission denied/);
});
await test('everyone can comment and read; spam rules apply', async () => {
  await visitor('8.8.8.6');
  await q(`select post_comment('Mia','so pretty','')`);
  await q(`select post_comment('Bot','x','filled')`);
  assert.deepEqual((await q('select name from list_comments()')).map((r) => r.name), ['Mia']);
  await assert.rejects(q(`select post_comment('Mia','so pretty','')`), /duplicate/);
  await assert.rejects(q(`select post_comment('','hi','')`), /invalid/);
  for (let i = 0; i < 4; i++) await q(`select post_comment('Mia',$1,'')`, ['n' + i]);
  await assert.rejects(q(`select post_comment('Mia','again','')`), /rate_limited/);
  await assert.rejects(q('delete from comments'), /permission denied/);
});
await test('money gifts: owner only, validated, name hidden, can be blocked', async () => {
  await db.exec('reset role'); await db.exec(sql('../supabase/update_money.sql')); await db.exec(sql('../supabase/update_money.sql'));
  await visitor('8.8.9.1');
  const k = (await q(`select create_tree('mona',$1) k`, [tree]))[0].k;
  const w = { gcash: '09171234567', maya: '', gotyme: '', account_name: 'Mona Santos' };
  const save = (key, value) => q(`select save_wallets('mona',$1,$2)`, [key, value]);
  assert.equal((await q(`select get_tree('mona') t`))[0].t.has_money, false);
  await assert.rejects(save('wrong', w), /bad_key/);
  await assert.rejects(save(k, { ...w, gcash: '123' }), /wallet/);
  await assert.rejects(save(k, { ...w, account_name: '' }), /wallet/);
  await save(k, w);
  const got = (await q(`select get_wallets('mona') w`))[0].w;
  assert.equal(got.account_name, 'Mo••• Sa•••');
  assert.equal((await q(`select get_tree('mona') t`))[0].t.has_money, true);
  await assert.rejects(q('select * from tree_wallets'), /permission denied/);
  await q(`select report_tree('mona')`); await q(`select report_tree('mona')`);
  await db.exec('reset role'); assert.equal((await q('select count(*)::int n from tree_reports'))[0].n, 1);
  await db.exec('update tree_wallets set blocked = true'); await visitor('8.8.9.2');
  assert.equal((await q(`select get_wallets('mona') w`))[0].w, null);
  await assert.rejects(save(k, w), /blocked/);
});
await test('stickers are public; money notes are for the owner only', async () => {
  await db.exec('reset role'); await db.exec(sql('../supabase/update_gifts.sql')); await db.exec(sql('../supabase/update_gifts.sql'));
  await visitor('8.8.9.5');
  const k = (await q(`select create_tree('gigi',$1) k`, [tree]))[0].k;
  const gift = { author_name: 'Ben', message: 'for you', kind: 'present', sticker: '🎉', amount: 100, method: 'gcash', reference: 'REF99999' };
  const send = (value) => q(`select submit_gift('gigi',$1)`, [value]);
  await assert.rejects(send(gift), /invalid/); // no wallet on this tree yet
  await q(`select save_wallets('gigi',$1,$2)`, [k, { gcash: '09171234567', account_name: 'Gigi Cruz' }]);
  await assert.rejects(send({ ...gift, reference: '' }), /invalid/);
  await send(gift);
  const pub = JSON.stringify([await q(`select * from list_stickers('gigi')`), await q(`select * from list_ornaments('gigi')`)]);
  assert.ok(pub.includes('🎉') && !pub.includes('REF99999') && !pub.includes('100,'));
  await assert.rejects(q(`select * from owner_extras('gigi','wrong')`), /bad_key/);
  const [x] = await q(`select * from owner_extras('gigi',$1)`, [k]);
  assert.equal(x.amount, 100); assert.equal(x.reference, 'REF99999');
});
console.log(`\n${passed} security tests passed`);
