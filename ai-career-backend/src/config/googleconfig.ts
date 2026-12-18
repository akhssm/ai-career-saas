import { google } from "googleapis";
import dotenv from "dotenv";

dotenv.config();

export function createOAuth2Client() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  return new google.auth.OAuth2(clientId, clientSecret, "postmessage");
}

// Shared read-only verifier retains Google's JWKS public certificate cache in memory.
export const idTokenVerifier = createOAuth2Client();

export function prewarmGoogleCerts() {
  idTokenVerifier.getFederatedSignonCertsAsync().catch(() => {});
}
