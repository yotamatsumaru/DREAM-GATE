import { SignJWT, jwtVerify, type JWTPayload } from 'jose';

const SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || 'dev-secret-change-me-please-please-please-please',
);

const ALG = 'HS256';

export interface AuthPayload extends JWTPayload {
  sub: string; // userId
  role: 'ASPIRANT' | 'AGENCY' | 'ADMIN';
  email: string;
}

export async function signToken(payload: Omit<AuthPayload, 'iat' | 'exp'>) {
  return new SignJWT(payload as JWTPayload)
    .setProtectedHeader({ alg: ALG })
    .setIssuedAt()
    .setExpirationTime(process.env.JWT_EXPIRES_IN || '7d')
    .sign(SECRET);
}

export async function verifyToken(token: string): Promise<AuthPayload | null> {
  try {
    const { payload } = await jwtVerify(token, SECRET, { algorithms: [ALG] });
    return payload as AuthPayload;
  } catch {
    return null;
  }
}
