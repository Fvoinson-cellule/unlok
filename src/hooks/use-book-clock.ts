import { useEffect, useState } from "react";

/** Live clock shared by every book offer, including already open checkouts. */
export function useBookClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const tick = () => setNow(new Date());
    tick();
    const interval = window.setInterval(tick, 1000);
    return () => window.clearInterval(interval);
  }, []);
  return now;
}