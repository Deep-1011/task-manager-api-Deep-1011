// Promise-based mutex. Node runs JS on one thread, but check-in/out may await I/O
// (database, payment, gate hardware), so critical sections are serialized explicitly.
class Mutex {
  constructor() { this.tail = Promise.resolve(); }
  runExclusive(fn) {
    const run = this.tail.then(() => fn());
    this.tail = run.catch(() => {});
    return run;
  }
}
module.exports = Mutex;
