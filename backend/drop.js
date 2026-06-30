const mongoose = require('mongoose');

async function drop() {
  await mongoose.connect('mongodb://127.0.0.1:27017/trustshare');
  await mongoose.connection.db.dropDatabase();
  console.log('Database dropped');
  process.exit(0);
}
drop();
