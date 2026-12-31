import {
  ClassroomEnvironmentConfig,
  OfflineClassroomPack,
  OfflineCompletionReceipt,
} from '../types/curriculum';
import { sanitizeClassroomEnvironment } from '../storage/localDb';

const PACK_PREFIX = 'SABI-PACK:';
const RECEIPT_PREFIX = 'SABI-DONE:';
const SYNC_CHANNEL_NAME = 'sabistem-classroom-sync';

function fnv1aHex(str: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

function utf8ToBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

function base64UrlToUtf8(b64url: string): string {
  const padded = b64url.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  const binary = atob(padded + '='.repeat(padLen));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export function encodeOfflinePack(pack: OfflineClassroomPack): string {
  const sanitizedPack: OfflineClassroomPack = {
    ...pack,
    environment: pack.environment
      ? sanitizeClassroomEnvironment(
          pack.environment as ClassroomEnvironmentConfig & Record<string, unknown>
        )
      : undefined,
  };
  const json = JSON.stringify(sanitizedPack);
  const checksum = fnv1aHex(json);
  return `${PACK_PREFIX}${checksum}:${utf8ToBase64Url(json)}`;
}

export function decodeOfflinePack(rawInput: string): OfflineClassroomPack {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    throw new Error('Pack input is empty.');
  }

  let parsed: unknown;
  if (trimmed.startsWith(PACK_PREFIX)) {
    const body = trimmed.slice(PACK_PREFIX.length);
    const colonIdx = body.indexOf(':');
    if (colonIdx <= 0) {
      throw new Error('Malformed SABI-PACK code.');
    }
    const expectedChecksum = body.slice(0, colonIdx);
    const payloadB64 = body.slice(colonIdx + 1);
    let jsonStr = '';
    try {
      jsonStr = base64UrlToUtf8(payloadB64);
    } catch {
      throw new Error('Corrupted SABI-PACK base64 payload.');
    }
    if (fnv1aHex(jsonStr) !== expectedChecksum) {
      throw new Error('Checksum mismatch — pack code was modified or truncated.');
    }
    parsed = JSON.parse(jsonStr);
  } else {
    parsed = JSON.parse(trimmed);
  }

  const obj = parsed as Partial<OfflineClassroomPack>;
  if (
    obj.kind !== 'SABI-PACK' ||
    !Array.isArray(obj.customLessons) ||
    !Array.isArray(obj.assignments)
  ) {
    throw new Error('Invalid SabiSTEM classroom pack structure.');
  }
  return {
    ...(obj as OfflineClassroomPack),
    environment: obj.environment
      ? sanitizeClassroomEnvironment(
          obj.environment as ClassroomEnvironmentConfig & Record<string, unknown>
        )
      : undefined,
  };
}

export function encodeCompletionReceipt(
  receipt: OfflineCompletionReceipt
): string {
  const json = JSON.stringify(receipt);
  const checksum = fnv1aHex(json);
  return `${RECEIPT_PREFIX}${checksum}:${utf8ToBase64Url(json)}`;
}

export function decodeCompletionReceipt(
  rawInput: string
): OfflineCompletionReceipt {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    throw new Error('Receipt input is empty.');
  }

  let parsed: unknown;
  if (trimmed.startsWith(RECEIPT_PREFIX)) {
    const body = trimmed.slice(RECEIPT_PREFIX.length);
    const colonIdx = body.indexOf(':');
    if (colonIdx <= 0) {
      throw new Error('Malformed SABI-DONE receipt code.');
    }
    const expectedChecksum = body.slice(0, colonIdx);
    const payloadB64 = body.slice(colonIdx + 1);
    let jsonStr = '';
    try {
      jsonStr = base64UrlToUtf8(payloadB64);
    } catch {
      throw new Error('Corrupted SABI-DONE receipt payload.');
    }
    if (fnv1aHex(jsonStr) !== expectedChecksum) {
      throw new Error('Checksum mismatch — receipt code was modified or truncated.');
    }
    parsed = JSON.parse(jsonStr);
  } else {
    parsed = JSON.parse(trimmed);
  }

  const obj = parsed as Partial<OfflineCompletionReceipt>;
  if (obj.kind !== 'SABI-DONE' || !obj.submission?.assignmentId) {
    throw new Error('Invalid SabiSTEM completion receipt structure.');
  }
  return obj as OfflineCompletionReceipt;
}

export type ClassroomSyncEvent =
  | { type: 'pack-updated' }
  | { type: 'submission-updated' }
  | { type: 'env-updated' };

export function broadcastClassroomEvent(event: ClassroomSyncEvent): void {
  if (typeof BroadcastChannel === 'undefined') return;
  try {
    const channel = new BroadcastChannel(SYNC_CHANNEL_NAME);
    channel.postMessage(event);
    channel.close();
  } catch {
    // Graceful no-op
  }
}

export function subscribeClassroomEvents(
  handler: (event: ClassroomSyncEvent) => void
): () => void {
  if (typeof BroadcastChannel === 'undefined') {
    return () => {};
  }
  try {
    const channel = new BroadcastChannel(SYNC_CHANNEL_NAME);
    channel.onmessage = (msg: MessageEvent<ClassroomSyncEvent>) => {
      if (msg.data?.type) handler(msg.data);
    };
    return () => channel.close();
  } catch {
    return () => {};
  }
}
