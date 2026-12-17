import { google } from "googleapis";
import dotenv from "dotenv";

dotenv.config();

export function createOAuth2Client() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  return new google.auth.OAuth2(clientId, clientSecret, "postmessage");
}

export const oauth2client = createOAuth2Client();
