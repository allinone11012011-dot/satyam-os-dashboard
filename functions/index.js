const { onCall, HttpsError } = require("firebase-functions/v2/https");
const { initializeApp } = require("firebase-admin/app");
const { getDatabase } = require("firebase-admin/database");

initializeApp({ databaseURL: "https://satyam-os-default-rtdb.firebaseio.com" });

exports.requestPremiumAccess = onCall({
  region: "asia-south1",
  maxInstances: 4,
  timeoutSeconds: 15,
}, async (request) => {
  if (!request.auth) throw new HttpsError("unauthenticated", "Sign in to request Premium access.");
  const uid = request.auth.uid;
  const note = request.data && request.data.note;
  if (note !== undefined && (typeof note !== "string" || note.length > 300)) {
    throw new HttpsError("invalid-argument", "The optional note must be 300 characters or fewer.");
  }
  const token = request.auth.token || {};
  const db = getDatabase();
  const now = Date.now();
  const requestRef = db.ref("premiumRequests").push();
  const stateRef = db.ref("premiumRequestState").child(uid);
  let failure = "rate-limit";
  const result = await stateRef.transaction((current) => {
    const state = current && typeof current === "object" ? current : {};
    if (state.pendingRequestId) { failure = "pending"; return; }
    const timestamps = Array.isArray(state.timestamps) ? state.timestamps : [];
    const recent = timestamps.map(Number).filter((n) => Number.isFinite(n) && n > now - 86400000 && n <= now);
    if (recent.length >= 3) { failure = "rate-limit"; return; }
    return { timestamps: [...recent, now], pendingRequestId: requestRef.key };
  }, undefined, false);
  if (!result.committed) {
    if (failure === "pending") throw new HttpsError("already-exists", "You already have a pending Premium request.");
    throw new HttpsError("resource-exhausted", "Request limit reached. You can send at most three requests in 24 hours.");
  }
  try {
    await requestRef.set({
      uid,
      displayName: String(token.name || token.email || "SATYAM OS user").slice(0, 100),
      email: String(token.email || "").slice(0, 160),
      note: String(note || "").trim().slice(0, 300),
      status: "pending",
      createdAt: now
    });
  } catch (error) {
    await stateRef.child("pendingRequestId").remove().catch(() => {});
    throw new HttpsError("internal", "Your request could not be saved. Please try again.");
  }
  return { requestId: requestRef.key, status: "pending" };
});
