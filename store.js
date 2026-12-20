function openLog(db) {
  db.execSync(`
    CREATE TABLE IF NOT EXISTS visits (
      id TEXT PRIMARY KEY, shop TEXT, outcome TEXT, note TEXT,
      created INTEGER, synced INTEGER DEFAULT 0,
      attempts INTEGER DEFAULT 0, due INTEGER DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS receipts (id TEXT PRIMARY KEY, payload TEXT);
  `);
  const run = (sql, ...args) => db.runSync(sql, ...args);
  const all = (sql, ...args) => db.getAllSync(sql, ...args);
  let busy = false;
  return {
    add({ id, shop, outcome, note, created }) {
      run(
        "INSERT INTO visits(id,shop,outcome,note,created) VALUES(?,?,?,?,?)",
        id,
        shop,
        outcome,
        note,
        created,
      );
    },
    today(now = new Date()) {
      const start = new Date(now);
      start.setHours(0, 0, 0, 0);
      const end = new Date(start);
      end.setDate(end.getDate() + 1);
      return all(
        "SELECT * FROM visits WHERE created>=? AND created<? ORDER BY created DESC",
        +start,
        +end,
      );
    },
    // Local endpoint. Replaying after a crash returns the original receipt.
    accept({ id, shop, outcome, note, created }) {
      run(
        "INSERT OR IGNORE INTO receipts VALUES(?,?)",
        id,
        JSON.stringify({ shop, outcome, note, created }),
      );
    },
    async sync(send, force = false, now = Date.now()) {
      if (busy) return;
      busy = true;
      try {
        const queue = all(
          "SELECT * FROM visits WHERE synced=0 AND due<=? ORDER BY created",
          force ? Number.MAX_SAFE_INTEGER : now,
        );
        for (const visit of queue) {
          try {
            await send(visit);
          } catch {
            const delay = Math.min(300000, 5000 * 2 ** visit.attempts);
            run(
              "UPDATE visits SET attempts=attempts+1,due=? WHERE id=?",
              now + delay,
              visit.id,
            );
            continue;
          }
          run("UPDATE visits SET synced=1 WHERE id=?", visit.id);
        }
      } finally {
        busy = false;
      }
    },
  };
}
module.exports = { openLog };
