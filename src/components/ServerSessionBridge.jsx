import { useEffect } from 'react';

const sessionTabKey = 'starlending-runtime-tab-id';

function createTabId() {
  if (typeof window.crypto?.randomUUID === 'function') {
    return window.crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function getRuntimeWatchUrl() {
  let tabId = '';

  try {
    tabId = window.sessionStorage.getItem(sessionTabKey) || '';

    if (!tabId) {
      tabId = createTabId();
      window.sessionStorage.setItem(sessionTabKey, tabId);
    }
  } catch {
    tabId = createTabId();
  }

  return `/api/runtime/watch?tabId=${encodeURIComponent(tabId)}`;
}

function ServerSessionBridge() {
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.EventSource === 'undefined') {
      return undefined;
    }

    const sessionStream = new window.EventSource(getRuntimeWatchUrl());

    return () => {
      sessionStream.close();
    };
  }, []);

  return null;
}

export default ServerSessionBridge;
