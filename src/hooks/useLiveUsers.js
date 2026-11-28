import { useEffect, useState } from 'react';
import { getInitialLiveCount, subscribeLiveUsers } from '../services/liveUsersService';

export function useLiveUsers() {
  const [countText, setCountText] = useState(getInitialLiveCount);

  useEffect(() => {
    const unsub = subscribeLiveUsers((formatted) => {
      setCountText(formatted);
    });
    return unsub;
  }, []);

  return countText;
}
