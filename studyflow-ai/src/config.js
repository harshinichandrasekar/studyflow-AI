/**
 * StudyFlow AI runtime configuration.
 *
 * GOOGLE_CLIENT_ID: a Google OAuth 2.0 Web client ID. Leave empty to keep the
 *   Google button disabled. When set, "Continue with Google" uses Google Identity
 *   Services. In production, verify the ID token on your own server.
 *
 * AI_PLANNER_ENDPOINT: optional URL of an AI planning service (see src/planner/index.js).
 *   Leave empty to use the transparent rule-based "AI Study Planner Prototype".
 */
export const CONFIG = {
  GOOGLE_CLIENT_ID: "",
  AI_PLANNER_ENDPOINT: "",
};
