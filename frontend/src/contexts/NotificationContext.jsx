import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { API_BASE, wishoraApi } from '../services/api';
import { useAuth } from './AuthContext';

const NotificationContext = createContext(null);

function parseSseBlock(block, onEvent) {
  if (!block.trim()) return;
  let eventName = 'message';
  const dataLines = [];
  for (const line of block.split('\n')) {
    if (!line || line.startsWith(':')) continue;
    if (line.startsWith('event:')) {
      eventName = line.slice(6).trim();
    } else if (line.startsWith('data:')) {
      dataLines.push(line.slice(5).trimStart());
    }
  }
  if (dataLines.length === 0) return;
  const rawData = dataLines.join('\n');
  try {
    onEvent(eventName, JSON.parse(rawData));
  } catch {
    onEvent(eventName, rawData);
  }
}

async function consumeSseStream({ url, token, signal, onOpen, onEvent }) {
  const response = await fetch(url, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'text/event-stream',
    },
    cache: 'no-store',
    signal,
  });

  if (!response.ok || !response.body) {
    throw new Error(`Notification stream error (${response.status})`);
  }

  onOpen?.();
  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, '\n');

    let boundary;
    while ((boundary = buffer.indexOf('\n\n')) !== -1) {
      const rawBlock = buffer.slice(0, boundary);
      buffer = buffer.slice(boundary + 2);
      parseSseBlock(rawBlock, onEvent);
    }
  }
}

export function NotificationProvider({ children }) {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [streamConnected, setStreamConnected] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [activeGreetingId, setActiveGreetingId] = useState(null);
  const [justOpenedEventIds, setJustOpenedEventIds] = useState([]);
  const [toastNotification, setToastNotification] = useState(null);
  const [lastLiveEventAt, setLastLiveEventAt] = useState(0);

  const toastTimerRef = useRef(null);
  const itemsRef = useRef([]);
  const unreadCountRef = useRef(0);
  const modalOpenRef = useRef(false);
  const activeGreetingIdRef = useRef(null);

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  useEffect(() => {
    unreadCountRef.current = unreadCount;
  }, [unreadCount]);

  useEffect(() => {
    modalOpenRef.current = modalOpen;
  }, [modalOpen]);

  useEffect(() => {
    activeGreetingIdRef.current = activeGreetingId;
  }, [activeGreetingId]);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToastNotification(null);
  }, []);

  const showToast = useCallback((notification) => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setToastNotification(notification);
    toastTimerRef.current = setTimeout(() => {
      setToastNotification(null);
      toastTimerRef.current = null;
    }, 8000);
  }, []);

  const refreshInbox = useCallback(async () => {
    const token = localStorage.getItem('wishora_token');
    if (!user || !token) {
      setItems([]);
      setUnreadCount(0);
      return;
    }
    try {
      const data = await wishoraApi.getNotifications();
      const nextItems = Array.isArray(data?.items) ? data.items : [];
      setItems(nextItems);
      setUnreadCount(typeof data?.unreadCount === 'number' ? data.unreadCount : 0);
    } catch {
      // Silent retry on next poll or SSE reconnect
    }
  }, [user]);

  const markAllRead = useCallback(async (greetingId = null) => {
    if (!user) return;
    try {
      const data = await wishoraApi.markNotificationsRead(greetingId ? { greetingId } : {});
      const nextItems = Array.isArray(data?.items) ? data.items : [];
      setItems(nextItems);
      setUnreadCount(typeof data?.unreadCount === 'number' ? data.unreadCount : 0);
    } catch {
      // Ignore transient network errors
    }
  }, [user]);

  const markItemRead = useCallback(async (eventId) => {
    if (!user || !eventId) return;
    setItems((prev) =>
      prev.map((item) => (item.eventId === eventId ? { ...item, seenBySender: true } : item))
    );
    setUnreadCount((prev) => Math.max(0, prev - 1));
    try {
      const data = await wishoraApi.markNotificationsRead({ eventId });
      if (Array.isArray(data?.items)) setItems(data.items);
      if (typeof data?.unreadCount === 'number') setUnreadCount(data.unreadCount);
    } catch {
      // Ignore transient network errors
    }
  }, [user]);

  const openInbox = useCallback((greetingId = null) => {
    const scopeId = greetingId ?? null;
    const unreadInScope = itemsRef.current.filter(
      (item) => !item.seenBySender && (scopeId == null || item.greetingId === scopeId)
    );
    if (unreadInScope.length > 0) {
      const ids = unreadInScope.map((item) => item.eventId);
      setJustOpenedEventIds(ids);
      setItems((prev) =>
        prev.map((item) =>
          scopeId == null || item.greetingId === scopeId
            ? { ...item, seenBySender: true }
            : item
        )
      );
      setUnreadCount((prev) => Math.max(0, prev - unreadInScope.length));
    } else {
      setJustOpenedEventIds([]);
    }
    setActiveGreetingId(scopeId);
    setModalOpen(true);
    dismissToast();
    if (unreadInScope.length > 0 || unreadCountRef.current > 0) {
      markAllRead(scopeId);
    }
  }, [dismissToast, markAllRead]);

  const closeInbox = useCallback(() => {
    setModalOpen(false);
    setActiveGreetingId(null);
    setJustOpenedEventIds([]);
  }, []);

  useEffect(() => {
    const token = localStorage.getItem('wishora_token');
    if (!user || !token) {
      setItems([]);
      setUnreadCount(0);
      setStreamConnected(false);
      setModalOpen(false);
      dismissToast();
      return;
    }

    let cancelled = false;
    let reconnectTimer = null;
    let backoffMs = 1500;
    let activeController = null;

    setLoading(true);
    refreshInbox().finally(() => {
      if (!cancelled) setLoading(false);
    });

    const handleLiveEvent = (eventName, payload) => {
      if (cancelled || !payload) return;

      if (eventName === 'connected') {
        setStreamConnected(true);
        if (typeof payload.unreadCount === 'number') {
          setUnreadCount(payload.unreadCount);
        }
        return;
      }

      if (eventName === 'notification' && payload.eventId) {
        const alreadyExists = itemsRef.current.some((existing) => existing.eventId === payload.eventId);
        const viewingSameScope =
          modalOpenRef.current &&
          (activeGreetingIdRef.current == null || activeGreetingIdRef.current === payload.greetingId);

        if (viewingSameScope) {
          setItems((prev) => {
            if (prev.some((existing) => existing.eventId === payload.eventId)) return prev;
            return [{ ...payload, seenBySender: true }, ...prev].slice(0, 200);
          });
          setJustOpenedEventIds((prev) =>
            prev.includes(payload.eventId) ? prev : [...prev, payload.eventId]
          );
          setLastLiveEventAt(Date.now());
          wishoraApi.markNotificationsRead({ eventId: payload.eventId }).catch(() => {});
          return;
        }

        if (!alreadyExists) {
          setItems((prev) => {
            if (prev.some((existing) => existing.eventId === payload.eventId)) return prev;
            return [payload, ...prev].slice(0, 200);
          });
          if (!payload.seenBySender) {
            setUnreadCount((prevCount) => prevCount + 1);
            setLastLiveEventAt(Date.now());
            showToast(payload);
          }
        }
      }
    };

    const connectStream = async () => {
      if (cancelled) return;
      const latestToken = localStorage.getItem('wishora_token');
      if (!latestToken) return;

      activeController = new AbortController();
      const streamUrl = `${API_BASE}/api/notifications/stream`;

      try {
        await consumeSseStream({
          url: streamUrl,
          token: latestToken,
          signal: activeController.signal,
          onOpen: () => {
            backoffMs = 1500;
            setStreamConnected(true);
          },
          onEvent: handleLiveEvent,
        });
      } catch {
        // Expected on abort or network drop; reconnect below
      } finally {
        if (!cancelled) {
          setStreamConnected(false);
          const delay = backoffMs;
          backoffMs = Math.min(backoffMs * 2, 15000);
          reconnectTimer = setTimeout(() => {
            refreshInbox();
            connectStream();
          }, delay);
        }
      }
    };

    connectStream();

    const backupPoll = setInterval(() => {
      if (document.visibilityState === 'visible') {
        refreshInbox();
      }
    }, 20000);

    const onWindowFocus = () => refreshInbox();
    window.addEventListener('focus', onWindowFocus);

    return () => {
      cancelled = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (activeController) activeController.abort();
      clearInterval(backupPoll);
      window.removeEventListener('focus', onWindowFocus);
    };
  }, [user, refreshInbox, showToast, dismissToast]);

  return (
    <NotificationContext.Provider
      value={{
        items,
        unreadCount,
        loading,
        streamConnected,
        modalOpen,
        activeGreetingId,
        setActiveGreetingId,
        openInbox,
        closeInbox,
        markAllRead,
        markItemRead,
        justOpenedEventIds,
        refreshInbox,
        toastNotification,
        dismissToast,
        lastLiveEventAt,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  return useContext(NotificationContext);
}
