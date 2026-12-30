#!/usr/bin/env node
/**
 * scripts/set-role.js
 *
 * Gives an existing user a role. Needed once per database, to create the
 * first super admin - after that, use the Users page in the app.
 *
 * Usage:
 *   npm run set-role -- someone@example.com super_admin
 *
 * Uses MONGO_URI from the environment, or from services/api/.env.
 */

const path = require("path");
const { createRequire } = require("module");

// Resolve packages the way the API does, wherever npm installed them.
const apiRequire = createRequire(
  path.resolve(__dirname, "../services/api/package.json")
);
const mongoose = apiRequire("mongoose");
apiRequire("dotenv").config({
  path: path.resolve(__dirname, "../services/api/.env"),
  quiet: true,
});

const ROLES = ["student", "recruiter", "faculty", "admin", "super_admin"];

async function main() {
  const [email, role] = process.argv.slice(2);

  if (!email || !ROLES.includes(role)) {
    throw new Error(`Usage: npm run set-role -- <email> <${ROLES.join("|")}>`);
  }
  if (!process.env.MONGO_URI) {
    throw new Error("MONGO_URI is not set.");
  }

  await mongoose.connect(process.env.MONGO_URI);

  const { matchedCount } = await mongoose.connection.db
    .collection("users")
    .updateOne(
      { email: email.trim().toLowerCase() },
      { $set: { role, updatedAt: new Date() } }
    );

  if (!matchedCount) {
    throw new Error(`No user with the email ${email}. Register in the app first.`);
  }

  console.log(`${email} is now ${role}. Sign out and back in to see the change.`);
}

main()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
