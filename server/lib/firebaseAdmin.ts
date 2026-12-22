import { initializeApp, getApps, getApp } from "firebase-admin/app";
import { getAuth, DecodedIdToken } from "firebase-admin/auth";
import { env, securityConfig } from "../config/env.ts";

export const adminApp =
  getApps().length > 0
    ? getApp()
    : initializeApp({ projectId: env.firebase.projectId });

const adminAuth = getAuth(adminApp);

export type VerifiedTokenClaims = {
  uid: string;
  email?: string;
  email_verified?: boolean;
  name?: string;
};

type TokenVerifier = (
  idToken: string,
  checkRevoked?: boolean
) => Promise<VerifiedTokenClaims>;

const defaultVerifier: TokenVerifier = async (
  idToken: string,
  checkRevoked = securityConfig.firebaseCheckRevoked
) => {
  const decoded: DecodedIdToken = await adminAuth.verifyIdToken(idToken, checkRevoked);
  return {
    uid: decoded.uid,
    email: decoded.email,
    email_verified: decoded.email_verified,
    name: decoded.name,
  };
};

let activeVerifier: TokenVerifier = defaultVerifier;

export function setTokenVerifierForTesting(verifier: TokenVerifier | null): void {
  if (!env.isTest) {
    throw new Error("Token verifier override is restricted to test environments.");
  }
  activeVerifier = verifier ?? defaultVerifier;
}

export async function verifyFirebaseToken(
  idToken: string,
  checkRevoked = securityConfig.firebaseCheckRevoked
): Promise<VerifiedTokenClaims> {
  if (!idToken?.trim()) {
    throw new Error("Authentication token is required.");
  }
  return activeVerifier(idToken.trim(), checkRevoked);
}
