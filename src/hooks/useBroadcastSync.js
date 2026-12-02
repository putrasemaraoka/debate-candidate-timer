import { useEffect, useRef, useState } from 'react';
import { createTimerChannel, isBroadcastSupported } from '../services/broadcastService';

/**
 * Manages BroadcastChannel connection lifecycle and message dispatching.
 */
export function useBroadcastSync(onMessage) {
  const [supported] = useState(() => isBroadcastSupported());
  const channelRef = useRef(null);
  const onMessageRef = useRef(onMessage);

  useEffect(() => {
    onMessageRef.current = onMessage;
  }, [onMessage]);

  useEffect(() => {
    const channel = createTimerChannel((msg) => {
      if (typeof onMessageRef.current === 'function') {
        onMessageRef.current(msg);
      }
    });
    channelRef.current = channel;

    return () => {
      channel.close();
      channelRef.current = null;
    };
  }, []);

  const post = (type, payload = {}, senderId = '') => {
    if (!channelRef.current) return false;
    return channelRef.current.post(type, payload, senderId);
  };

  return {
    supported,
    post,
  };
}
