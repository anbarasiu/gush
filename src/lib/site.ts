if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').catch(() => {});
}

// Segment page views, as on the old site. Only on the real domain, so local work and tests are not counted.
if (location.hostname === 'gush.anbuu.in') {
  const KEY = 'Lu2jLPZGHHcVJhBLhHEYAQ0CNDZGqSOE';
  // Calls queued on this array are replayed by Segment's script once it loads.
  const queue = [['page']] as unknown[][] & { _writeKey?: string; SNIPPET_VERSION?: string };
  queue._writeKey = KEY;
  queue.SNIPPET_VERSION = '4.15.3';
  (window as unknown as { analytics: unknown }).analytics = queue;
  const script = document.createElement('script');
  script.async = true;
  script.src = `https://cdn.segment.com/analytics.js/v1/${KEY}/analytics.min.js`;
  document.head.append(script);
}
