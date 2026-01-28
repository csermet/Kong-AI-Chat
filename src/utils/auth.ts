import CryptoJS from 'crypto-js';
import type { User, RuntimeConfig } from '../types';

const SESSION_KEY = 'kong-ai-chat-session';

export function decryptUsers(encryptedUsers: string, secret: string): User[] {
  try {
    const bytes = CryptoJS.AES.decrypt(encryptedUsers, secret);
    const decrypted = bytes.toString(CryptoJS.enc.Utf8);
    return JSON.parse(decrypted);
  } catch {
    console.error('Failed to decrypt users');
    return [];
  }
}

export function validateUser(
  username: string,
  password: string,
  config: RuntimeConfig
): boolean {
  const users = decryptUsers(config.auth.encryptedUsers, config.auth.secret);
  return users.some((u) => u.username === username && u.password === password);
}

export function saveSession(username: string): void {
  localStorage.setItem(SESSION_KEY, JSON.stringify({ username, timestamp: Date.now() }));
}

export function getSession(): { username: string; timestamp: number } | null {
  try {
    const stored = localStorage.getItem(SESSION_KEY);
    if (stored) {
      return JSON.parse(stored);
    }
  } catch {
    // ignore
  }
  return null;
}

export function clearSession(): void {
  localStorage.removeItem(SESSION_KEY);
}

export function isSessionValid(): boolean {
  const session = getSession();
  if (!session) return false;

  // Session 24 saat geçerli
  const twentyFourHours = 24 * 60 * 60 * 1000;
  return Date.now() - session.timestamp < twentyFourHours;
}
