// One key per visit keeps separate tabs from overwriting unrelated visits.
const prefix = "rounds:v1:visit:";
function rows() {
  return Object.keys(localStorage)
    .filter(key => key.startsWith(prefix))
    .map(key => JSON.parse(localStorage.getItem(key)));
}
function save(row) {
  localStorage.setItem(prefix + row.id, JSON.stringify(row));
}
export default {
  add(visit) {
    save({...visit, synced: 0, attempts: 0, due: 0});
  },
  today() {
    const day = new Date().toDateString();
    return rows().filter(v => new Date(v.created).toDateString() === day)
      .sort((a,b) => b.created - a.created);
  },
  accept(v) {
    localStorage.setItem("rounds:v1:receipt:" + v.id, "ok");
  },
  sync(send, force) {
    for (const row of rows()) {
      if (row.synced || (!force && row.due > Date.now())) continue;
      try {
        send(row);
        row.synced = 1;
      } catch {
        row.due = Date.now() + Math.min(300000, 5000 * 2 ** row.attempts++);
      }
      save(row);
    }
  }
};
