import { useEffect, useRef } from 'react';

export function useNotifications() {
  const permissionRef = useRef(Notification.permission);

  async function requestPermission() {
    if ('Notification' in window) {
      const perm = await Notification.requestPermission();
      permissionRef.current = perm;
      return perm;
    }
    return 'denied';
  }

  function notifyWicket(ballData) {
    if (permissionRef.current !== 'granted') return;
    if (!('Notification' in window)) return;
    new Notification('🎯 WICKET! Krikbuzz Live', {
      body: ballData.commentary || `${ballData.batsman} is OUT!`,
      icon: '/cricket.svg',
      badge: '/cricket.svg',
      tag: `wicket-${ballData.seq}`,
    });
  }

  function notifySix(ballData) {
    if (permissionRef.current !== 'granted') return;
    if (!('Notification' in window)) return;
    new Notification('💥 SIX! Krikbuzz Live', {
      body: ballData.commentary || `Massive six!`,
      icon: '/cricket.svg',
      tag: `six-${ballData.seq}`,
    });
  }

  return { requestPermission, notifyWicket, notifySix };
}
