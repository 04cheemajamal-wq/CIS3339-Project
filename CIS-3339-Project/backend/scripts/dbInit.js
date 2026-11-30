// Database initialization script (D1/D2 "database initialization")
// Run it with:  cd backend  ->  npm run db:init
//
// What it does, in order:
//   1. Connects to MongoDB using MONGO_URL from the .env file
//   2. Wipes the collections so every run starts from the same clean state
//   3. Creates the organization whose _id matches ORG_ID in .env
//   4. Creates the two demo logins: user/user (viewer) and admin/admin (editor)
//   5. Adds sample clients, services, and events (15 of each, so DataTable paging can be tested)
//   6. Signs some clients up for events (event registrations)
//   7. Adds a second organization with a little data, for the org isolation test
//   8. Creates the indexes the app relies on
//
// All sample people, events, and addresses are made up.

require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const { orgs, users, clients, services, events } = require('../models/models');

// ---------- Helpers ----------

// Makes a date that is "days" away from today (negative = in the past)
function daysFromToday(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(10, 0, 0, 0);
  return d;
}

// Builds a list of fake clients for one org
function makeClients(orgId, count, prefix) {
  const firstNames = ['Alex', 'Blake', 'Casey', 'Drew', 'Emery', 'Finley', 'Gray', 'Harper',
    'Indy', 'Jordan', 'Kai', 'Logan', 'Morgan', 'Noel', 'Oakley', 'Parker', 'Quinn', 'Riley'];
  const lastNames = ['Sample', 'Tester', 'Demo', 'Example', 'Placeholder', 'Mockley'];
  const zips = ['11111', '22222', '33333', '44444']; // fake zips, used by the dashboard zip chart
  const list = [];
  for (let i = 0; i < count; i++) {
    list.push({
      _id: new mongoose.Types.ObjectId(),
      firstName: firstNames[i % firstNames.length],
      lastName: `${prefix}${lastNames[i % lastNames.length]}`,
      email: `client${i + 1}@example.com`,
      phoneNumber: { primary: `555-010-${String(i + 1).padStart(4, '0')}` },
      address: {
        line1: `${100 + i} Example St`,
        city: 'Sampletown',
        county: 'Demo County',
        zip: zips[i % zips.length]
      },
      orgs: [orgId]
    });
  }
  return list;
}

// Builds a list of fake services for one org
function makeServices(orgId, count, prefix) {
  const names = ['Food Pantry', 'Clothing Drive', 'Tutoring', 'Health Screening', 'Job Help',
    'Tax Help', 'Computer Class', 'Legal Clinic', 'Senior Lunch', 'Youth Sports',
    'ESL Class', 'Vaccine Clinic', 'Resume Workshop', 'Book Club', 'Art Class'];
  const list = [];
  for (let i = 0; i < count; i++) {
    list.push({
      _id: new mongoose.Types.ObjectId(),
      name: `${prefix}${names[i % names.length]}`,
      description: `Sample description for ${names[i % names.length].toLowerCase()}.`,
      status: 'Active',
      org: orgId
    });
  }
  return list;
}

// Builds a list of fake events for one org. Dates are spread out from
// 50 days ago to 55 days ahead so the dashboard "past two months" chart has data.
function makeEvents(orgId, count, prefix, serviceList) {
  const list = [];
  for (let i = 0; i < count; i++) {
    list.push({
      _id: new mongoose.Types.ObjectId(),
      org: orgId,
      name: `${prefix}Community Event ${i + 1}`,
      services: [serviceList[i % serviceList.length]._id],
      date: daysFromToday(-50 + i * 7),
      address: {
        line1: `${200 + i} Demo Ave`,
        city: 'Sampletown',
        county: 'Demo County',
        zip: '11111'
      },
      description: `Sample event number ${i + 1}.`,
      attendees: []
    });
  }
  return list;
}

// ---------- Main ----------

async function init() {
  // Stop early with a clear message if .env is missing values
  if (!process.env.MONGO_URL || !process.env.ORG_ID) {
    console.error('MONGO_URL and ORG_ID must be set in backend/.env');
    process.exit(1);
  }
  if (!mongoose.Types.ObjectId.isValid(process.env.ORG_ID)) {
    console.error('ORG_ID in .env is not a valid MongoDB ObjectId (24 hex characters)');
    process.exit(1);
  }

  mongoose.set('strictQuery', false);
  await mongoose.connect(process.env.MONGO_URL);
  console.log('Connected to MongoDB');

  // 1. Wipe everything so each run gives the same result
  await Promise.all([
    orgs.deleteMany({}),
    users.deleteMany({}),
    clients.deleteMany({}),
    services.deleteMany({}),
    events.deleteMany({})
  ]);
  console.log('Cleared old data');

  // 2. Main organization: its _id has to match ORG_ID, because every route filters by it
  const mainOrgId = new mongoose.Types.ObjectId(process.env.ORG_ID);
  await orgs.create({ _id: mainOrgId, name: 'Community Center' });

  // 3. Demo logins. Passwords are hashed with bcrypt, same as login in routes/users.js expects
  const saltRounds = 10;
  await users.create([
    {
      _id: new mongoose.Types.ObjectId(),
      username: 'user',
      password: await bcrypt.hash('user', saltRounds),
      role: 'viewer',
      org: mainOrgId
    },
    {
      _id: new mongoose.Types.ObjectId(),
      username: 'admin',
      password: await bcrypt.hash('admin', saltRounds),
      role: 'editor',
      org: mainOrgId
    }
  ]);

  // 4. Sample data for the main org (15 each, enough to see page 2 in the DataTable)
  const mainClients = makeClients(mainOrgId, 15, '');
  const mainServices = makeServices(mainOrgId, 15, '');
  const mainEvents = makeEvents(mainOrgId, 15, '', mainServices);

  // 5. Event registrations: put the first few clients on the first few events
  mainEvents[0].attendees = [mainClients[0]._id, mainClients[1]._id, mainClients[2]._id];
  mainEvents[1].attendees = [mainClients[0]._id, mainClients[3]._id];
  mainEvents[2].attendees = [mainClients[4]._id];

  await clients.insertMany(mainClients);
  await services.insertMany(mainServices);
  await events.insertMany(mainEvents);

  // 6. Second organization, so you can show users can't see another org's records
  const otherOrgId = new mongoose.Types.ObjectId();
  await orgs.create({ _id: otherOrgId, name: 'Other Organization' });
  const otherServices = makeServices(otherOrgId, 2, 'Other Org ');
  await clients.insertMany(makeClients(otherOrgId, 2, 'OtherOrg'));
  await services.insertMany(otherServices);
  await events.insertMany(makeEvents(otherOrgId, 2, 'Other Org ', otherServices));

  // 7. Indexes the app relies on
  //    - one username per org (login looks users up by username + org)
  //    - faster lookups by org, which every list/search route filters on
  await users.collection.createIndex({ username: 1, org: 1 }, { unique: true });
  await clients.collection.createIndex({ orgs: 1 });
  await services.collection.createIndex({ org: 1 });
  await events.collection.createIndex({ org: 1, date: -1 });

  console.log('Database initialized:');
  console.log(`  Org: Community Center (${mainOrgId})`);
  console.log('  Logins: user/user (viewer), admin/admin (editor)');
  console.log(`  ${mainClients.length} clients, ${mainServices.length} services, ${mainEvents.length} events (3 with registrations)`);
  console.log('  Plus "Other Organization" with 2 clients, 2 services, 2 events for isolation testing');
}

init()
  .catch((err) => {
    console.error('Database initialization failed:', err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
