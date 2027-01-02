import "../../.tools/checkdb/node_modules/fake-indexeddb/auto/index.mjs"
import assert from "node:assert/strict"
import { database, fresh, writeProfile, revision, readProfile } from "../../src/model.ts"
import { candidate, inspect, stageGuest, commitLocal, clearDevice } from "../../src/replica.ts"
async function run() {
  if (!globalThis.sessionStorage) globalThis.sessionStorage = { removeItem() {} }
  const a = crypto.randomUUID(),
    b = crypto.randomUUID()
  const guest = {
    ...fresh(),
    name: "Guest",
    custom: [{ fr: "lac", vi: "hồ", topic: "Eau", level: "A1" }],
    updated: 1,
    revisionId: crypto.randomUUID(),
  }
  assert.equal(await writeProfile(guest, "0"), true)
  assert.deepEqual(await candidate(a), guest)
  const profile = await stageGuest(a, guest)
  const before = await inspect(a)
  assert.ok(before.queued)
  assert.equal(before.migration, before.queued.event)
  assert.equal(await candidate(b), undefined)
  assert.equal((await readProfile(b)).custom.length, 0)
  const local = { ...profile, name: "A", revisionId: crypto.randomUUID() }
  assert.ok(await writeProfile(local, revision(profile), a))
  const row = {
    user_id: a,
    version: 1,
    payload: profile,
    generation: 0,
    updated_at: new Date().toISOString(),
  }
  assert.equal(await commitLocal(a, revision(profile), row, before.queued), false)
  assert.equal(await commitLocal(b, "0", row), false)
  const latest = await inspect(a)
  assert.equal(latest.queued.event, local.revisionId)
  assert.ok(await commitLocal(a, revision(local), { ...row, version: 2, payload: local }, latest.queued))
  const after = await inspect(a)
  assert.equal(after.queued, undefined)
  assert.equal(after.migration, undefined)
  assert.equal(after.local.name, "A")
  assert.deepEqual(
    (await (await database()).get("profiles", "backup:" + a + ":" + before.queued.event)).guest,
    guest,
  )
  await clearDevice(a)
  assert.deepEqual(await readProfile(), guest)
  assert.equal((await inspect(a)).base, undefined)
  console.log("IndexedDB OK: guest backup, isolation, stale ACK, queue, cleanup")
}
run().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
