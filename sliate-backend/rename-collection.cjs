require('dotenv').config();
const mongoose = require('mongoose');

async function renameCollection() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to DB');

    const db = mongoose.connection.db;
    
    const collections = await db.listCollections({ name: 'lecturers' }).toArray();
    if (collections.length > 0) {
      const usersCol = await db.listCollections({ name: 'users' }).toArray();
      if (usersCol.length > 0) {
        const usersCount = await db.collection('users').countDocuments();
        if (usersCount === 0) {
          console.log('Users collection exists but is empty. Dropping it...');
          await db.collection('users').drop();
          await db.collection('lecturers').rename('users');
          console.log('Successfully renamed collection "lecturers" to "users"');
        } else {
          console.log(`Users collection has ${usersCount} documents. Will not overwrite. Need manual intervention.`);
        }
      } else {
        await db.collection('lecturers').rename('users');
        console.log('Successfully renamed collection "lecturers" to "users"');
      }
    } else {
      console.log('Collection "lecturers" does not exist');
    }
    
    await mongoose.disconnect();
    console.log('Disconnected');
  } catch (err) {
    console.error('Error:', err);
    process.exit(1);
  }
}

renameCollection();
