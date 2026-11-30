const VAULT_KEY_STORAGE = 'together-local-vault-seed-v1';

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function deriveAesKey(): Promise<CryptoKey> {
  const encoder = new TextEncoder();
  const seedMaterial = encoder.encode(`${VAULT_KEY_STORAGE}:${window.location.origin}`);
  const hashBuffer = await window.crypto.subtle.digest('SHA-256', seedMaterial);
  return window.crypto.subtle.importKey(
    'raw',
    hashBuffer,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export async function encryptLocalValue(plainText: string): Promise<string> {
  if (!plainText) return '';
  if (typeof window === 'undefined' || !window.crypto?.subtle) {
    return plainText;
  }
  const key = await deriveAesKey();
  const iv = window.crypto.getRandomValues(new Uint8Array(12));
  const encoded = new TextEncoder().encode(plainText);
  const cipherBuffer = await window.crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    encoded
  );
  const cipherBytes = new Uint8Array(cipherBuffer);
  return `enc:v1:${bytesToBase64(iv)}:${bytesToBase64(cipherBytes)}`;
}

export async function decryptLocalValue(storedValue: string): Promise<string> {
  if (!storedValue) return '';
  if (!storedValue.startsWith('enc:v1:')) {
    return storedValue;
  }
  if (typeof window === 'undefined' || !window.crypto?.subtle) {
    return storedValue;
  }
  try {
    const parts = storedValue.split(':');
    if (parts.length !== 4) return storedValue;
    const iv = base64ToBytes(parts[2]);
    const cipherBytes = base64ToBytes(parts[3]);
    const key = await deriveAesKey();
    const plainBuffer = await window.crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: new Uint8Array(iv) },
      key,
      new Uint8Array(cipherBytes)
    );
    return new TextDecoder().decode(plainBuffer);
  } catch {
    return '[Encrypted Value]';
  }
}
