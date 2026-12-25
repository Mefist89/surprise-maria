const invitation = document.querySelector('.invitation');
const music = document.querySelector('.music');

// The native disclosure opens the scene independently of audio playback.
invitation.addEventListener('click', () => {
  music.play().catch(() => {
    // The player stays available if the browser blocks playback.
    music.focus();
  });
}, { once: true });

const touchHearts = document.querySelector('.touch-hearts');

document.addEventListener('pointerdown', (event) => {
  if (event.button !== 0) return;

  for (let i = 0; i < 3; i++) {
    const heart = document.createElement('span');
    heart.style.left = event.clientX + 'px';
    heart.style.top = event.clientY + 'px';
    touchHearts.append(heart);
  }
}, { passive: true });

touchHearts.addEventListener('animationend', (event) => event.target.remove());

// The audio clock also handles seeking, replay and changes in playback speed.
const drive = document.querySelector('.drive');
const car = drive.querySelector('.mercedes');
let travel = 0;
let circumference = 0;
let frame;

function positionCar() {
  if (!circumference || !Number.isFinite(music.duration) || !music.duration) return;
  const distance = travel * (music.ended ? 1 : music.currentTime / music.duration);
  car.style.transform = 'translateX(' + distance + 'px)';
  car.style.setProperty('--spin', distance / circumference + 'turn');
}

const petalLayer = document.querySelector('.petals');
const finaleStart = 180;
const petals = [];

function createPetals() {
  const count = 36;
  for (let i = 0; i < count; i++) {
    const element = document.createElement('span');
    const phase = i * 2.4;
    const size = 0.8 + 0.2 * Math.cos(phase);
    element.style.opacity = 0.78 + 0.15 * Math.cos(phase);
    element.style.left = (6 + (i * 37 + 9) % 86) + '%';
    element.style.fontSize = 'clamp(' + 18 * size + 'px, ' + 4 * size + 'vmin, ' + 34 * size + 'px)';
    element.hidden = true;
    petalLayer.append(element);
    petals.push({ element, phase, duration: 8 + 1.5 * Math.sin(phase),
      // Longer intervals at first, then a fuller shower.
      start: Math.pow(i / (count - 1), 0.74) });
  }
}

function positionPetals() {
  const elapsed = music.currentTime - finaleStart;
  const length = music.duration - finaleStart;
  if (!Number.isFinite(length) || length <= 0) return;
  if (elapsed < 0 || elapsed >= length || music.ended) {
    if (petals.length) petalLayer.hidden = true;
    return;
  }
  if (!petals.length) createPetals();
  petalLayer.hidden = false;
  for (const { element, phase, duration, start } of petals) {
    const progress = (elapsed - start * (length - duration)) / duration;
    const hidden = progress < 0 || progress >= 1;
    if (element.hidden !== hidden) element.hidden = hidden;
    if (hidden) continue;

    const angle = phase + progress * 9;
    const drift = 5 * Math.sin(angle) + 2 * Math.sin(elapsed * 0.75);
    const tilt = 0.67 + 0.33 * Math.cos(angle * 1.8);
    const rotation = phase + 0.85 * Math.sin(angle) + progress * 3;
    const y = `calc(${progress * 100}vh + ${progress * 2}em)`;
    element.style.transform = `translate(${drift}vmin, ${y}) rotate(${rotation}rad) scaleX(${tilt})`;
  }
}

function syncWithMusic() {
  cancelAnimationFrame(frame);
  positionCar();
  positionPetals();
  if (!music.paused && !music.ended) frame = requestAnimationFrame(syncWithMusic);
}

const driveSize = new ResizeObserver(() => {
  travel = drive.clientWidth - car.getBoundingClientRect().width;
  circumference = Math.PI * car.getBoundingClientRect().width * 64 / 480;
  positionCar();
});
driveSize.observe(drive);
driveSize.observe(car);

for (const event of ['playing', 'pause', 'ended', 'seeked', 'durationchange']) {
  music.addEventListener(event, syncWithMusic);
}

// Keep timed scenes aligned with the player. Ambient loops such as swaying
// stems continue independently, including after the music ends.
const scene = document.querySelector('#scene');
let timedAnimations = [];

function syncScene() {
  if (!timedAnimations.length) {
    timedAnimations = scene.getAnimations({ subtree: true }).filter(
      animation => Number.isFinite(animation.effect.getComputedTiming().endTime)
    );
  }
  const time = music.currentTime * 1000;
  for (const animation of timedAnimations) {
    animation.currentTime = time;
    animation.playbackRate = music.playbackRate;
    if (music.paused) animation.pause();
    else if (time < animation.effect.getComputedTiming().endTime) animation.play();
  }
}

for (const event of ['playing', 'pause', 'seeked', 'ratechange']) {
  music.addEventListener(event, syncScene);
}
