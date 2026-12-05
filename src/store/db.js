// In-memory data store. Swap these maps for a database later without touching controllers.
const db = {
  users: new Map(),  // id -> { id, name, email, passwordHash, role }
  events: new Map(), // id -> { id, title, description, date, time, organizerId, participants: Set<userId>, createdAt, updatedAt }
  seq: { user: 1, event: 1 },
};
db.reset = () => { db.users.clear(); db.events.clear(); db.seq.user = 1; db.seq.event = 1; };
module.exports = db;
