export const CHANNEL_NAME = 'debate-timer-channel';

export const BC_EVENTS = {
  REQUEST_STATE: 'REQUEST_STATE',
  STATE_RESPONSE: 'STATE_RESPONSE',
  START: 'START',
  PAUSE: 'PAUSE',
  RESUME: 'RESUME',
  RESET: 'RESET',
  UPDATE_DURATION: 'UPDATE_DURATION',
  UPDATE_PRESET: 'UPDATE_PRESET',
  UPDATE_WARNING: 'UPDATE_WARNING',
  UPDATE_AUDIO: 'UPDATE_AUDIO',
  UPDATE_IDENTITY: 'UPDATE_IDENTITY',
  TIMER_FINISHED: 'TIMER_FINISHED',
  WARNING_TRIGGERED: 'WARNING_TRIGGERED',
  CONNECTION_STATUS: 'CONNECTION_STATUS',
  AUDIO_STATUS: 'AUDIO_STATUS',
};

export function isBroadcastSupported() {
  return typeof window !== 'undefined' && typeof window.BroadcastChannel === 'function';
}

export function createTimerChannel(onMessage) {
  if (!isBroadcastSupported()) {
    return {
      supported: false,
      post: () => false,
      close: () => {},
    };
  }

  const channel = new BroadcastChannel(CHANNEL_NAME);

  const handleMessage = (event) => {
    if (event?.data && typeof onMessage === 'function') {
      onMessage(event.data);
    }
  };

  channel.addEventListener('message', handleMessage);

  return {
    supported: true,
    post: (type, payload = {}, senderId = '') => {
      try {
        channel.postMessage({
          type,
          payload,
          senderId,
          timestamp: Date.now(),
        });
        return true;
      } catch {
        return false;
      }
    },
    close: () => {
      channel.removeEventListener('message', handleMessage);
      channel.close();
    },
  };
}
