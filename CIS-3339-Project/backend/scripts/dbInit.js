// D1: Database initialization script
//
//   npm run db:init    Adds anything that is missing. Never deletes data.
//                      Safe to run again: it will not create duplicates.
//   npm run db:reset   Deletes ALL data in the 5 collections first, then runs db:init.
//                      Only use this when you want a completely fresh database.
//
// What it makes sure exists:
//   1. The organization whose _id matches ORG_ID in .env
//   2. The two demo logins (viewer + editor), with bcrypt-hashed passwords
//   3. 15 sample clients, services, and events, with 3 events that have registrations
//   4. A second organization with a little data, for the org isolation test
//   5. The indexes the app relies on
//
// All sample people, events, and addresses are made up.

require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const { orgs, users, clients, services, events } = require('../models/models');

const RESET = process.argv.includes('--reset');

// ---------- 1. Check the configuration first ----------

// Seed logins can come from .env; if they are not set we use the required defaults.
const config = {
  MONGO_URL: process.env.MONGO_URL,
  ORG_ID: process.env.ORG_ID,
  JWT_SECRET: process.env.JWT_SECRET,
  viewerUser: process.env.SEED_VIEWER_USERNAME || 'user',
  viewerPass: process.env.SEED_VIEWER_PASSWORD || 'user',
  editorUser: process.env.SEED_EDITOR_USERNAME || 'admin',
  editorPass: process.env.SEED_EDITOR_PASSWORD || 'admin'
};

function checkConfig() {
  const problems = [];
  if (!config.MONGO_URL) problems.push('MONGO_URL is missing');
  if (!config.ORG_ID) problems.push('ORG_ID is missing');
  else if (!/^[a-fA-F0-9]{24}$/.test(config.ORG_ID)) {
    problems.push('ORG_ID must be a 24-character MongoDB ObjectId (letters a-f and numbers)');
  }
  if (!config.JWT_SECRET) problems.push('JWT_SECRET is missing (the backend needs it to log in)');
  if (problems.length) {
    console.error('Configuration problems in backend/.env:');
    problems.forEach((p) => console.error('  - ' + p));
    process.exit(1); // nonzero exit code = something is wrong
  }
}

// ---------- 2. Sample data (fixed, so every run produces the same records) ----------

// Makes a date that is "days" away from today (negative = in the past)
function daysFromToday(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(10, 0, 0, 0);
  return d;
}

// Fake clients. Each client's email is unique, so we use it to find existing ones.
function sampleClients(prefix, emailPrefix, count) {
  const firstNames = ['Alex', 'Blake', 'Casey', 'Drew', 'Emery', 'Finley', 'Gray', 'Harper',
    'Indy', 'Jordan', 'Kai', 'Logan', 'Morgan', 'Noel', 'Oakley'];
  const lastNames = ['Sample', 'Tester', 'Demo', 'Example', 'Placeholder', 'Mockley'];
  const zips = ['11111', '22222', '33333', '44444']; // fake zips for the dashboard zip chart
  const list = [];
  for (let i = 0; i < count; i++) {
    list.push({
      firstName: firstNames[i % firstNames.length],
      lastName: `${prefix}${lastNames[i % lastNames.length]}`,
      email: `${emailPrefix}client${i + 1}@example.com`,
      phoneNumber: { primary: `555-010-${String(i + 1).padStart(4, '0')}` },
      address: {
        line1: `${100 + i} Example St`,
        city: 'Sampletown',
        county: 'Demo County',
        zip: zips[i % zips.length]
      }
    });
  }
  return list;
}

// Fake services. Found again by name + org.
function sampleServices(prefix, count) {
  const names = ['Food Pantry', 'Clothing Drive', 'Tutoring', 'Health Screening', 'Job Help',
    'Tax Help', 'Computer Class', 'Legal Clinic', 'Senior Lunch', 'Youth Sports',
    'ESL Class', 'Vaccine Clinic', 'Resume Workshop', 'Book Club', 'Art Class'];
  return names.slice(0, count).map((n) => ({
    name: `${prefix}${n}`,
    description: `Sample description for ${n.toLowerCase()}.`,
    status: 'Active'
  }));
}

// Fake events. Found again by name + org. Dates go from 50 days ago to 48 days ahead,
// so the dashboard "past two months" chart has data.
function sampleEvents(prefix, count) {
  const list = [];
  for (let i = 0; i < count; i++) {
    list.push({
      name: `${prefix}Community Event ${i + 1}`,
      date: daysFromToday(-50 + i * 7),
      address: { line1: `${200 + i} Demo Ave`, city: 'Sampletown', county: 'Demo County', zip: '11111' },
      description: `Sample event number ${i + 1}.`
    });
  }
  return list;
}

// ---------- 3. "Add if missing" helpers ----------
// updateOne with upsert: true means "find this record; if it isn't there, create it".
// $setOnInsert only fills in fields when the record is NEW, so existing data is never overwritten.

const created = { orgs: 0, users: 0, clients: 0, services: 0, events: 0 };

async function ensure(model, key, filter, newFields) {
  const result = await model.updateOne(filter, { $setOnInsert: newFields }, { upsert: true });
  created[key] += result.upsertedCount;
}

async function seedOrg(orgId, name, clientPrefix, emailPrefix, serviceEventPrefix, count) {
  // Organization
  await ensure(orgs, 'orgs', { _id: orgId }, { name });

  // Clients (found by email)
  for (const c of sampleClients(clientPrefix, emailPrefix, count)) {
    const { email, ...rest } = c;
    await ensure(clients, 'clients', { email }, { ...rest, orgs: [orgId] });
  }

  // Services (found by name + org)
  const serviceList = sampleServices(serviceEventPrefix, count);
  for (const s of serviceList) {
    const { name: sName, ...rest } = s;
    await ensure(services, 'services', { name: sName, org: orgId }, rest);
  }

  // Look up the real _ids, so events link to the clients/services that are in the database now
  const serviceDocs = await services.find({ org: orgId, name: { $in: serviceList.map((s) => s.name) } });
  const serviceId = (name) => serviceDocs.find((d) => d.name === name)._id;
  const clientDocs = await clients.find({ orgs: orgId, email: { $regex: `^${emailPrefix}client` } });
  const clientId = (n) => clientDocs.find((d) => d.email === `${emailPrefix}client${n}@example.com`)._id;

  // Registrations: event 1 has clients 1-3, event 2 has clients 1 and 4, event 3 has client 5
  const registrations = { 0: [1, 2, 3], 1: [1, 4], 2: [5] };

  const eventList = sampleEvents(serviceEventPrefix, count);
  for (let i = 0; i < eventList.length; i++) {
    const { name: eName, ...rest } = eventList[i];
    const attendees = (registrations[i] || []).filter((n) => n <= count).map(clientId);
    await ensure(events, 'events', { name: eName, org: orgId }, {
      ...rest,
      services: [serviceId(serviceList[i % serviceList.length].name)],
      attendees
    });
  }
}

// ---------- 4. Main ----------

async function init() {
  checkConfig();

  mongoose.set('strictQuery', false);
  await mongoose.connect(config.MONGO_URL);
  console.log('Connected to MongoDB');

  // Reset only happens with the explicit --reset flag (npm run db:reset)
  if (RESET) {
    await Promise.all([orgs, users, clients, services, events].map((m) => m.deleteMany({})));
    console.log('RESET: deleted all orgs, users, clients, services, and events');
  }

  const mainOrgId = new mongoose.Types.ObjectId(config.ORG_ID);
  // Fixed id for the second org, so re-running finds the same one instead of making a new one
  const otherOrgId = new mongoose.Types.ObjectId('000000000000000000000002');

  await seedOrg(mainOrgId, 'Community Center', '', '', '', 15);
  await seedOrg(otherOrgId, 'Other Organization', 'OtherOrg', 'otherorg-', 'Other Org ', 2);

  // Demo logins. The password is always set to the hashed value from .env,
  // so these two accounts are guaranteed to work after every run.
  const saltRounds = 10;
  const logins = [
    { username: config.viewerUser, password: config.viewerPass, role: 'viewer' },
    { username: config.editorUser, password: config.editorPass, role: 'editor' }
  ];
  for (const l of logins) {
    const result = await users.updateOne(
      { username: l.username, org: mainOrgId },
      {
        $set: { role: l.role, password: await bcrypt.hash(l.password, saltRounds) },
        $setOnInsert: { _id: new mongoose.Types.ObjectId() }
      },
      { upsert: true }
    );
    created.users += result.upsertedCount;
  }

  // Indexes the app relies on (creating an index that already exists does nothing)
  await users.collection.createIndex({ username: 1, org: 1 }, { unique: true });
  await clients.collection.createIndex({ orgs: 1 });
  await services.collection.createIndex({ org: 1 });
  await events.collection.createIndex({ org: 1, date: -1 });

  // Summary
  const total = {
    clients: await clients.countDocuments({ orgs: mainOrgId }),
    services: await services.countDocuments({ org: mainOrgId }),
    events: await events.countDocuments({ org: mainOrgId })
  };
  console.log(RESET ? 'Database reset and initialized:' : 'Database initialized:');
  console.log(`  Org: Community Center (${mainOrgId})`);
  console.log(`  Logins: ${config.viewerUser} (viewer), ${config.editorUser} (editor)`);
  console.log(`  Community Center now has ${total.clients} clients, ${total.services} services, ${total.events} events`);
  console.log(`  Created this run: ${created.orgs} orgs, ${created.users} users, ${created.clients} clients, ` +
    `${created.services} services, ${created.events} events (0 = already existed)`);
}

init()
  .catch((err) => {
    console.error('Database initialization failed:', err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
