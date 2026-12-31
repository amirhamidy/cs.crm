"use client";

import axiosInstance from "@/lib/axiosInstance";

const PUBLIC_KEY_URL = "/push/api/v1/public-key/";
const SUBSCRIPTIONS_URL = "/push/api/v1/subscriptions/";
const SERVICE_WORKER_URL = "/sw.js";

function decodeBase64Url(value: string): Uint8Array<ArrayBuffer> {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=");
  const binary = window.atob(padded);
  // Allocate an ArrayBuffer-backed view so it matches the DOM BufferSource type.
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));

  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }

  return bytes;
}

export function isPushSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window &&
    window.isSecureContext
  );
}

async function getRegistration(): Promise<ServiceWorkerRegistration> {
  const registration = await navigator.serviceWorker.register(
    SERVICE_WORKER_URL,
    {
      scope: "/",
      updateViaCache: "none",
    },
  );

  await navigator.serviceWorker.ready;
  return registration;
}

async function getPublicKey(): Promise<Uint8Array<ArrayBuffer>> {
  const { data } = await axiosInstance.get<{ public_key?: string }>(
    PUBLIC_KEY_URL,
  );

  if (!data?.public_key?.trim()) {
    throw new Error("کلید اعلان روی سرور تنظیم نشده است.");
  }

  return decodeBase64Url(data.public_key.trim());
}

async function registerSubscription(
  subscription: PushSubscription,
): Promise<void> {
  await axiosInstance.post(SUBSCRIPTIONS_URL, subscription.toJSON());
}

/**
 * Registers this browser and associates its subscription with the current user.
 * Call this only after the user has granted notification permission.
 */
export async function enablePush(): Promise<void> {
  if (!isPushSupported()) {
    throw new Error("اعلان در این مرورگر یا محیط پشتیبانی نمی‌شود.");
  }

  if (Notification.permission !== "granted") {
    throw new Error("اجازه نمایش اعلان صادر نشده است.");
  }

  const registration = await getRegistration();
  const applicationServerKey = await getPublicKey();

  let subscription = await registration.pushManager.getSubscription();

  if (subscription) {
    // Recreate the subscription if the server's VAPID key has changed.
    const currentKey = subscription.options.applicationServerKey;
    const currentBytes = currentKey ? new Uint8Array(currentKey) : null;
    const expectedKey = applicationServerKey;

    if (
      currentBytes &&
      (currentBytes.byteLength !== expectedKey.byteLength ||
        currentBytes.some((byte, index) => byte !== expectedKey[index]))
    ) {
      await subscription.unsubscribe();
      subscription = null;
    }
  }

  if (!subscription) {
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey,
    });
  }

  await registerSubscription(subscription);
}

/**
 * Removes the current browser endpoint from the current account, then
 * unsubscribes locally. Local unsubscribe is attempted even if the API fails.
 */
export async function disablePush(
  options: { removeFromServer?: boolean } = {},
): Promise<void> {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
  const removeFromServer = options.removeFromServer ?? true;

  try {
    const registration = await navigator.serviceWorker.getRegistration("/");
    const subscription = await registration?.pushManager.getSubscription();

    if (!subscription) return;

    const endpoint = subscription.endpoint;

    try {
      if (removeFromServer) {
        await axiosInstance.delete(SUBSCRIPTIONS_URL, {
          data: { endpoint },
        });
      }
    } finally {
      await subscription.unsubscribe().catch(() => false);
    }
  } catch (error) {
    // Logout must not be blocked by a push service/network failure.
    console.warn("[push] Unable to fully disable push notifications.", error);
  }
}
