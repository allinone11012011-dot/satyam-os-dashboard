// Run locally with Firebase Admin credentials already configured.
// Example: SATYAM_ADMIN_UID="the-owner-firebase-uid" node functions/set-admin-claim.js
const admin = require("firebase-admin");
admin.initializeApp({ credential: admin.credential.applicationDefault() });
const uid = process.env.SATYAM_ADMIN_UID;
if (!uid) throw new Error("Set SATYAM_ADMIN_UID to the owner's Firebase Authentication UID.");
(async () => {
  const user = await admin.auth().getUser(uid);
  await admin.auth().setCustomUserClaims(uid, { ...(user.customClaims || {}), admin: true });
  process.stdout.write("Admin claim enabled for the configured UID. Sign out and sign back in to refresh the token.\n");
  process.exit(0);
})().catch((error) => { process.stderr.write(String(error.message || error) + "\n"); process.exit(1); });
