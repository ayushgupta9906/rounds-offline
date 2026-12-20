const test = require("node:test");
const assert = require("node:assert/strict");
const { DatabaseSync } = require("node:sqlite");
const { openLog } = require("./store");
function setup() {
  const db = new DatabaseSync(":memory:");
  const adapter = {
    execSync: (sql) => db.exec(sql),
    runSync: (sql, ...args) => db.prepare(sql).run(...args),
    getAllSync: (sql, ...args) => db.prepare(sql).all(...args),
  };
  const log = openLog(adapter);
  log.add({
    id: "a",
    shop: "Ali's",
    outcome: "Order",
    note: "",
    created: Date.now(),
  });
  return { log, adapter };
}
test("lost acknowledgement survives reopening and retry is idempotent", async () => {
  const { log, adapter } = setup();
  await log.sync(
    (v) => {
      log.accept(v);
      throw Error("timeout");
    },
    false,
    100,
  );
  const reopened = openLog(adapter);
  await reopened.sync(log.accept, false, 5099);
  assert.equal(reopened.today()[0].synced, 0);
  await reopened.sync(log.accept, false, 5100);
  assert.equal(reopened.today()[0].synced, 1);
  assert.equal(adapter.getAllSync("SELECT * FROM receipts").length, 1);
});
test("older visits still sync and concurrent retries share one worker", async () => {
  const { log } = setup();
  log.add({ id: "b", shop: "Old", outcome: "Closed", note: "", created: 0 });
  const ids = [];
  const send = (v) => ids.push(v.id);
  await Promise.all([log.sync(send), log.sync(send)]);
  assert.deepEqual(ids, ["b", "a"]);
  assert.equal(log.today().length, 1);
});
