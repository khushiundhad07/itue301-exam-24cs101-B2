require('dotenv').config({ quiet: true });
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const connectDB = require('./config/db');
const Hub = require('./models/Hub');
const Customer = require('./models/Customer');

async function seed() {
  await connectDB();

  // 3 hubs, one not operational
  await Hub.deleteMany({});
  const hubs = await Hub.insertMany([
    { name: 'Ahmedabad Central Hub', city: 'Ahmedabad', pincode: '380001', isOperational: true },
    { name: 'Surat Ring Road Hub', city: 'Surat', pincode: '395002', isOperational: true },
    { name: 'Rajkot Old Hub', city: 'Rajkot', pincode: '360001', isOperational: false },
  ]);
  console.log(`Inserted ${hubs.length} hubs`);

  // Agent account: role set directly in DB (register always makes 'customer')
  await Customer.deleteOne({ email: 'agent@swiftparcel.com' });
  const hashed = await bcrypt.hash('Agent@123', 10);
  await Customer.create({
    name: 'Delivery Agent',
    email: 'agent@swiftparcel.com',
    password: hashed,
    phone: '9000000001',
    role: 'agent',
  });
  console.log('Agent created: agent@swiftparcel.com / Agent@123');

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
