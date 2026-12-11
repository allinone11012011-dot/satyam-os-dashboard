# SATYAM OS Owner Control Center

This GitHub Pages dashboard manages Creator Hub publishing, browser configuration, notifications, manual Premium access and devices.

## Firebase deployment required

The repository now includes a Firebase Realtime Database rules file and a callable Cloud Function for Premium requests. These are source files only; they are **not deployed automatically** by a GitHub Pages commit or by the Android APK workflow.

1. Install Firebase CLI and sign in to the Firebase project that owns `satyam-os-default-rtdb`.
2. In Firebase Authentication, confirm the owner account and copy its Firebase UID.
3. Set the custom admin claim once, from a trusted computer with Application Default Credentials:
   `SATYAM_ADMIN_UID="OWNER_UID" node functions/set-admin-claim.js`
4. Deploy rules and the callable function from this repository:
   `firebase use satyam-os`
   `firebase deploy --only database,functions`
5. Sign out and back into the dashboard and browser after the custom claim is assigned.

The database rules intentionally require `auth.token.admin === true` for owner records, configuration writes, content publishing, notifications, Premium grants and device controls. The Cloud Function requires an authenticated user, limits each UID to one pending request and three requests in a rolling 24-hour period, and validates the optional note.

## Important security notes

- The Firebase web API key in a client app is a public project identifier, not a server secret. Restrict it to required APIs and Android package/SHA fingerprints; protect data with Authentication, App Check where configured, custom claims and database rules.
- Never commit service-account JSON files, GitHub tokens or other private server credentials.
- The dashboard's existing GitHub Releases upload gateway remains separately deployed. Keep its GitHub token on the server only.
- Review the database rules against any additional Firebase paths used by other deployed app versions before deploying; the rules default-deny all paths not explicitly listed.
