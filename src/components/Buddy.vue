<template>
  <div class="buddy" :class="{ still: reducedMotion }" aria-live="polite">
    <Transition name="pop">
      <div v-if="visible" class="buddy-body" :class="{ party: mood === 'party' }">
        <p class="bubble">{{ message }}</p>
        <button type="button" class="close" aria-label="Dismiss buddy" @click="hide">×</button>
        <button
          type="button"
          class="creature"
          :class="trick"
          aria-label="Play a trick"
          @click="playTrick()"
        >
          <span v-if="trick === 'love' || mood === 'party'" class="sparks" aria-hidden="true">
            <i v-for="n in 6" :key="n" :style="{ '--n': n }">{{ trick === 'love' ? '♥' : '★' }}</i>
          </span>
          <svg viewBox="0 0 100 100" width="112" height="112" aria-hidden="true">
            <ellipse cx="50" cy="94" rx="27" ry="4" fill="#000" opacity="0.18" />
            <g class="sprout">
              <path
                d="M50 29 Q49 21 50 17"
                fill="none"
                stroke="#5fae6b"
                stroke-width="3"
                stroke-linecap="round"
              />
              <path
                d="M50 19 Q43 4 29 9 Q34 23 50 19 M50 19 Q57 3 72 8 Q66 23 50 19"
                fill="#93dd9a"
              />
            </g>
            <g :fill="accent" stroke="#fff" stroke-width="2">
              <ellipse cx="36" cy="90" rx="10" ry="6" />
              <ellipse cx="64" cy="90" rx="10" ry="6" />
              <path
                d="M50 27 C77 27 90 47 90 65 C90 83 73 91 50 91 C27 91 10 83 10 65 C10 47 23 27 50 27 Z"
              />
              <ellipse
                class="paw left"
                cx="14"
                cy="70"
                rx="7"
                ry="9"
                transform="rotate(30 14 70)"
              />
              <ellipse
                class="paw right"
                cx="86"
                cy="70"
                rx="7"
                ry="9"
                transform="rotate(-30 86 70)"
              />
            </g>
            <ellipse cx="50" cy="76" rx="23" ry="13" fill="#fff" opacity="0.42" />
            <ellipse
              cx="29"
              cy="42"
              rx="9"
              ry="5"
              fill="#fff"
              opacity="0.55"
              transform="rotate(-35 29 42)"
            />
            <g class="eyes">
              <g fill="#2a2145">
                <ellipse cx="35" cy="59" rx="7.5" ry="9" />
                <ellipse cx="65" cy="59" rx="7.5" ry="9" />
              </g>
              <g fill="#fff">
                <circle cx="37.5" cy="55" r="3.4" />
                <circle cx="67.5" cy="55" r="3.4" />
                <circle cx="32.5" cy="63" r="1.6" />
                <circle cx="62.5" cy="63" r="1.6" />
              </g>
            </g>
            <g v-if="trick === 'cool'" class="shades" fill="#111">
              <rect x="24" y="50" width="23" height="17" rx="7" />
              <rect x="53" y="50" width="23" height="17" rx="7" />
              <rect x="45" y="54" width="10" height="3" />
            </g>
            <g fill="#ff7a9c" opacity="0.6">
              <ellipse cx="24" cy="71" rx="7" ry="4.5" />
              <ellipse cx="76" cy="71" rx="7" ry="4.5" />
            </g>
            <path
              v-if="mood === 'party' || trick === 'dance' || trick === 'flip'"
              d="M42 68 Q50 70 58 68 Q56 81 50 81 Q44 81 42 68 Z"
              fill="#8c2f4b"
              stroke="#2a2145"
              stroke-width="2"
              stroke-linejoin="round"
            />
            <path
              v-else-if="trick === 'squish'"
              d="M44 72 Q50 67 56 72"
              fill="none"
              stroke="#2a2145"
              stroke-width="2.6"
              stroke-linecap="round"
            />
            <path
              v-else
              d="M42 70 Q46 76 50 70 Q54 76 58 70"
              fill="none"
              stroke="#2a2145"
              stroke-width="2.6"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </button>
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from 'vue';
import { useGoalStore } from '@/stores/goal';
import { useTimerStore } from '@/stores/timer';

defineProps<{ accent: string; reducedMotion: boolean }>();

// Change these to tune how often it appears
const MIN_MINUTES = 8;
const MAX_MINUTES = 20;
const SHOW_MS = 9000;
const TRICKS = ['spin', 'flip', 'squish', 'dance', 'love', 'cool'] as const;
const TRICK_LINES: Record<(typeof TRICKS)[number], string> = {
  spin: 'Wheee! 360° focus spin!',
  flip: 'Ta-da! Clean backflip!',
  squish: '*squish* Bouncing right back!',
  dance: 'Happy leaf wiggle dance!',
  love: 'Sending good energy your way!',
  cool: 'Too cool for distractions.',
};

const CHEERS = [
  // Cheer-up & warm
  "You've got this!",
  'Sending you a tiny pocket-sized high five!',
  "Rough moment? Deep breath. You're doing great.",
  'Hey! Just popping in to root for you.',
  'Your future self is already cheering for you.',
  'Even clouds take breaks. Be kind to yourself.',
  // Encouraging
  'One small step is still progress.',
  'Pick the next tiny task and start.',
  'Done beats perfect every single time.',
  "Look how far you've already come today!",
  'Steady beats speedy. Keep your own pace.',
  'Five focused minutes can flip the whole mood.',
  // Funny
  "I'm literally a blob with a leaf and I believe in you.",
  "Hydration check! Don't become a crispy raisin.",
  'Posture check! Uncurl like a majestic fern.',
  "If I had hands, I'd be clapping for you right now.",
  'Procrastination hates this one trick: doing just 2 minutes.',
  'Warning: excessive focus may cause sudden pride.',
  'No thoughts, just good vibes and mild photosynthesis.',
  // Cute
  'Boop! Just a little leaf friend passing by.',
  "*happy wiggle* You're doing awesome!",
  'Pocket cheerleader reporting for duty!',
  'Gold star for showing up today!',
  'Sip some water, then back at it.',
  'Roll your shoulders. Better?',
];
const PARTY = [
  'Goal done! Amazing work!',
  'You did it! Enjoy this win.',
  'Victory dance! Look at you go!',
  'Goal crushed! My little leaf is glowing.',
];
const TIMER_DONE = [
  'Focus session complete! Take a break.',
  'Time is up! Stretch those legs and rest your eyes.',
  'Ding ding! Great focus—go grab some water.',
];

const goalStore = useGoalStore();
const timerStore = useTimerStore();
const visible = ref(false);
const message = ref('');
const mood = ref<'cheer' | 'party'>('cheer');
let nextTimer: ReturnType<typeof setTimeout> | undefined;
let hideTimer: ReturnType<typeof setTimeout> | undefined;
const trick = ref<(typeof TRICKS)[number] | ''>('');
let trickTimer: ReturnType<typeof setTimeout> | undefined;

// Does the given trick, or a random one that differs from the last
let lastTrick = '';
function play(name?: (typeof TRICKS)[number], showReaction = false) {
  const options = TRICKS.filter((t) => t !== lastTrick);
  const next = name ?? options[Math.floor(Math.random() * options.length)];
  lastTrick = next;
  if (showReaction) {
    message.value = TRICK_LINES[next];
  }
  trick.value = '';
  clearTimeout(trickTimer);
  trickTimer = setTimeout(() => {
    trick.value = next;
    trickTimer = setTimeout(() => (trick.value = ''), 2000);
  }, 30);
  clearTimeout(hideTimer);
  hideTimer = setTimeout(hide, SHOW_MS);
}

function playTrick() {
  play(undefined, true);
}

let lastMessage = '';
function pick(list: string[]) {
  const options = list.length > 1 ? list.filter((m) => m !== lastMessage) : list;
  const next = options[Math.floor(Math.random() * options.length)];
  lastMessage = next;
  return next;
}

function show(list: string[], nextMood: 'cheer' | 'party' = 'cheer') {
  message.value = pick(list);
  mood.value = nextMood;
  visible.value = true;
  play();
}

function summon() {
  show(CHEERS);
}

defineExpose({
  summon,
});

function hide() {
  visible.value = false;
  clearTimeout(hideTimer);
  clearTimeout(trickTimer);
}

function scheduleNext() {
  const mins = MIN_MINUTES + Math.random() * (MAX_MINUTES - MIN_MINUTES);
  nextTimer = setTimeout(() => {
    // Stay quiet during focus sessions and when the tab is hidden
    if (!timerStore.running && document.visibilityState === 'visible') show(CHEERS);
    scheduleNext();
  }, mins * 60_000);
}

watch(
  () => goalStore.state.goalDone,
  (done) => done && show(PARTY, 'party'),
);
watch(
  () => timerStore.remainingSeconds,
  (s) => s === 0 && show(TIMER_DONE, 'party'),
);

let helloTimer: ReturnType<typeof setTimeout> | undefined;
onMounted(() => {
  helloTimer = setTimeout(() => show(CHEERS), 5000);
  scheduleNext();
});
onUnmounted(() => {
  clearTimeout(helloTimer);
  clearTimeout(nextTimer);
  clearTimeout(hideTimer);
  clearTimeout(trickTimer);
});
</script>

<style scoped>
.buddy {
  position: fixed;
  right: 24px;
  bottom: calc(110px + env(safe-area-inset-bottom));
  z-index: 25;
  pointer-events: none;
}
.buddy-body {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 6px;
}
.bubble {
  max-width: 220px;
  margin: 0;
  padding: 10px 14px;
  border-radius: 16px 16px 4px 16px;
  background: #fff;
  color: #1d1a35;
  font-size: 14px;
  font-weight: 600;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.28);
}
.creature {
  position: relative;
  padding: 0;
  border: 0;
  background: none;
  cursor: pointer;
  pointer-events: auto;
  animation: bob 1.8s ease-in-out infinite;
}
.party .creature {
  animation: jump 0.7s ease-in-out infinite;
}
.eyes {
  transform-origin: 50px 59px;
  animation: blink 3.5s infinite;
}
.pop-enter-active {
  transition:
    transform 0.5s cubic-bezier(0.34, 1.56, 0.64, 1),
    opacity 0.3s;
}
.pop-leave-active {
  transition:
    transform 0.3s ease-in,
    opacity 0.3s;
}
.pop-enter-from,
.pop-leave-to {
  transform: translateX(160px) rotate(360deg);
  opacity: 0;
}
@keyframes bob {
  50% {
    transform: translateY(-8px);
  }
}
@keyframes jump {
  40% {
    transform: translateY(-20px) rotate(-8deg);
  }
  70% {
    transform: translateY(0) rotate(6deg);
  }
}
@keyframes blink {
  0%,
  92%,
  100% {
    transform: scaleY(1);
  }
  96% {
    transform: scaleY(0.1);
  }
}
.close {
  width: 44px;
  height: 44px;
  margin-bottom: -10px;
  border: 0;
  border-radius: 50%;
  background: rgba(0, 0, 0, 0.35);
  color: #fff;
  font-size: 20px;
  cursor: pointer;
  pointer-events: auto;
}
.creature.spin svg {
  animation: spin 0.9s ease-in-out 2;
}
.creature.flip svg {
  animation: flip 1.2s ease-in-out;
}
.creature.squish svg {
  animation: squish 0.6s ease-in-out 3;
  transform-origin: bottom;
}
.creature.dance svg {
  animation: dance 0.5s ease-in-out 4;
  transform-origin: bottom;
}
.shades {
  animation: drop 0.5s ease-out;
}
.sparks i {
  position: absolute;
  left: 50%;
  top: 50%;
  color: #ff7a9c;
  font-style: normal;
  font-size: 20px;
  opacity: 0;
  animation: burst 1.2s ease-out calc(var(--n) * 0.08s) infinite;
}
.party .sparks i {
  color: #ffd45c;
}
@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
@keyframes flip {
  40% {
    transform: translateY(-46px) rotate(-180deg);
  }
  80% {
    transform: translateY(0) rotate(-360deg);
  }
  90% {
    transform: translateY(-8px) rotate(-360deg);
  }
  100% {
    transform: rotate(-360deg);
  }
}
@keyframes squish {
  35% {
    transform: scale(1.25, 0.7);
  }
  70% {
    transform: scale(0.85, 1.18) translateY(-10px);
  }
}
@keyframes dance {
  25% {
    transform: translateX(-14px) rotate(-16deg);
  }
  75% {
    transform: translateX(14px) rotate(16deg);
  }
}
@keyframes drop {
  from {
    transform: translateY(-34px);
    opacity: 0;
  }
}
@keyframes burst {
  0% {
    transform: translate(-50%, -50%) scale(0.4);
    opacity: 1;
  }
  100% {
    transform: translate(calc(-50% + (var(--n) - 3.5) * 26px), -80px) scale(1.2);
    opacity: 0;
  }
}
.sprout {
  transform-origin: 50px 29px;
  animation: sway 2.4s ease-in-out infinite;
}
.paw {
  transform-box: fill-box;
  transform-origin: center;
}
.creature:hover .paw.right,
.party .paw {
  animation: wave 0.45s ease-in-out infinite alternate;
}
@keyframes sway {
  0%,
  100% {
    transform: rotate(-7deg);
  }
  50% {
    transform: rotate(7deg);
  }
}
@keyframes wave {
  to {
    translate: 0 -9px;
  }
}
.still .creature.spin svg {
  transform: rotate(18deg);
}
.still .creature.flip svg {
  transform: translateY(-6px) rotate(-12deg);
}
.still .creature.squish svg {
  transform: scale(1.12, 0.88);
}
.still .creature.dance svg {
  transform: translateX(6px) rotate(10deg);
}
.still .sparks i {
  opacity: 1;
  transform: translate(calc(-50% + (var(--n) - 3.5) * 18px), -56px);
}
.still * {
  animation: none !important;
  transition: none !important;
}
</style>
