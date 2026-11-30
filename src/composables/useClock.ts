import { onMounted, onUnmounted, ref, type Ref } from 'vue';

// Shared singleton clock ticker so multiple consumers share one setInterval
const sharedNow = ref<Date>(new Date());
let subscriberCount = 0;
let intervalId: ReturnType<typeof setInterval> | null = null;

function startTicker() {
  if (intervalId !== null) return;
  sharedNow.value = new Date();
  intervalId = setInterval(() => {
    sharedNow.value = new Date();
  }, 1000);
}

function stopTicker() {
  if (intervalId !== null) {
    clearInterval(intervalId);
    intervalId = null;
  }
}

export function useClock(): { now: Ref<Date> } {
  onMounted(() => {
    subscriberCount += 1;
    startTicker();
  });

  onUnmounted(() => {
    subscriberCount = Math.max(0, subscriberCount - 1);
    if (subscriberCount === 0) {
      stopTicker();
    }
  });

  return { now: sharedNow };
}

export function formatTimeParts(date: Date, use24h: boolean): {
  hh: string;
  mm: string;
  ampm: string;
  sec: number;
} {
  const hours = date.getHours();
  const minutes = date.getMinutes();
  const sec = date.getSeconds();

  const mm = String(minutes).padStart(2, '0');
  if (use24h) {
    return {
      hh: String(hours).padStart(2, '0'),
      mm,
      ampm: '',
      sec,
    };
  }

  // Use Intl.DateTimeFormat for locale-aware dayPeriod while preserving crisp serif numerals
  let ampm = hours < 12 ? 'AM' : 'PM';
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }).formatToParts(date);
    const dayPeriod = parts.find((p) => p.type === 'dayPeriod');
    if (dayPeriod?.value) {
      ampm = dayPeriod.value.toUpperCase();
    }
  } catch {
    // Fallback already computed above
  }

  return {
    hh: String(hours % 12 || 12),
    mm,
    ampm,
    sec,
  };
}

export function formatDateChip(date: Date, compact = false): string {
  try {
    return new Intl.DateTimeFormat('en-AU', {
      weekday: compact ? 'short' : 'long',
      day: 'numeric',
      month: compact ? 'short' : 'long',
    }).format(date);
  } catch {
    return date.toDateString();
  }
}
