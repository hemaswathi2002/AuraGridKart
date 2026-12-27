import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { conflict, forbidden, unauthorized } from '@auragrid/shared';
import { env } from '../config/env';
import * as repo from '../repositories/user.repository';

// Compared against when the email is unknown, so response time does not reveal which emails exist.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 10);

const accessToken = (u: repo.PublicUser) =>
  jwt.sign({ role: u.role, email: u.email }, env.JWT_ACCESS_SECRET, {
    subject: u.id,
    expiresIn: env.JWT_ACCESS_EXPIRY as jwt.SignOptions['expiresIn'],
  });

async function issueTokens(user: repo.PublicUser) {
  const jti = randomUUID();
  const refresh = jwt.sign({}, env.JWT_REFRESH_SECRET, {
    subject: user.id,
    jwtid: jti,
    expiresIn: env.JWT_REFRESH_EXPIRY as jwt.SignOptions['expiresIn'],
  });
  await repo.saveRefreshToken(jti, user.id, new Date((jwt.decode(refresh) as jwt.JwtPayload).exp! * 1000));
  return { user, access_token: accessToken(user), refresh_token: refresh };
}

export async function register(name: string, email: string, password: string) {
  if (await repo.findByEmail(email)) throw conflict('An account with this email already exists', 'DUPLICATE_EMAIL');
  return issueTokens(await repo.insertUser(name, email, await bcrypt.hash(password, 10)));
}

export async function login(email: string, password: string) {
  const row = await repo.findByEmail(email);
  const ok = await bcrypt.compare(password, row?.password_hash ?? DUMMY_HASH);
  if (!row || !ok) throw unauthorized('Email or password is incorrect');
  if (row.status === 'blocked') throw forbidden('This account has been blocked');
  const { password_hash: _hash, ...user } = row;
  return issueTokens(user);
}

export async function refresh(token: string) {
  let payload: jwt.JwtPayload;
  try {
    payload = jwt.verify(token, env.JWT_REFRESH_SECRET, { algorithms: ['HS256'] }) as jwt.JwtPayload;
  } catch {
    throw unauthorized('Please sign in again');
  }
  if (!(await repo.isRefreshTokenActive(String(payload.jti)))) throw unauthorized('Please sign in again');
  const user = await repo.findById(String(payload.sub));
  if (!user || user.status === 'blocked') throw unauthorized('Please sign in again');
  return { access_token: accessToken(user) };
}
