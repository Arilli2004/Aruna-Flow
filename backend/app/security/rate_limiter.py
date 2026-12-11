from collections import defaultdict, deque
from threading import Lock
import time


class SlidingWindowRateLimiter:
    """Thread-safe in-memory sliding-window rate limiter for prototype auth and public endpoints."""

    def __init__(self, max_requests: int, window_seconds: int) -> None:
        self._max_requests = max_requests
        self._window_seconds = window_seconds
        self._hits: dict[str, deque[float]] = defaultdict(deque)
        self._lock = Lock()

    def check_and_record(self, key: str, now: float | None = None) -> tuple[bool, int]:
        """Return (allowed, retry_after_seconds)."""
        current = now if now is not None else time.monotonic()
        cutoff = current - self._window_seconds

        with self._lock:
            bucket = self._hits[key]
            while bucket and bucket[0] <= cutoff:
                bucket.popleft()

            if len(bucket) >= self._max_requests:
                retry_after = max(1, int(bucket[0] + self._window_seconds - current) + 1)
                return False, retry_after

            bucket.append(current)
            return True, 0

    def reset(self) -> None:
        with self._lock:
            self._hits.clear()
