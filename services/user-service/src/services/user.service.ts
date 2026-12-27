import { businessRule, notFound, serviceClient } from '@auragrid/shared';
import { env } from '../config/env';
import * as repo from '../repositories/user.repository';

const authClient = serviceClient(env.AUTH_URL, env.INTERNAL_API_KEY);

interface Account {
  id: string;
  name: string;
  email: string;
  role: string;
  status: string;
  created_at: string;
}

export async function getProfile(userId: string, requestId: string) {
  const account = await authClient.call<Account>(`/internal/users/${userId}`, { requestId });
  return { ...account, phone: await repo.getPhone(userId) };
}

export async function updateProfile(userId: string, name: string, phone: string | null, requestId: string) {
  await authClient.call(`/internal/users/${userId}`, { method: 'PATCH', body: { name }, requestId });
  await repo.setPhone(userId, phone);
  return getProfile(userId, requestId);
}

export const listUsers = (query: string, requestId: string) =>
  authClient.raw<Account[]>(`/internal/users?${query}`, { requestId });

export async function setStatus(adminId: string, userId: string, status: string, requestId: string) {
  if (adminId === userId) throw businessRule('You cannot block your own account');
  return authClient.call(`/internal/users/${userId}/status`, { method: 'PATCH', body: { status }, requestId });
}

export async function getAddress(userId: string, id: string) {
  const address = await repo.findAddress(userId, id);
  if (!address) throw notFound('Address not found');
  return address;
}

export async function updateAddress(userId: string, id: string, input: repo.AddressInput) {
  await getAddress(userId, id);
  return repo.saveAddress(userId, input, id);
}

export async function removeAddress(userId: string, id: string) {
  if (!(await repo.deleteAddress(userId, id))) throw notFound('Address not found');
}
