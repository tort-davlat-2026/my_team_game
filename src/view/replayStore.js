import { validReplay } from '../sim/core/Replay.js';

const KEY = 'besh-davlat.last-replay';

export function saveReplay(data) {
  try {
    if (!validReplay(data)) return false;
    localStorage.setItem(KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

export function lastReplay() {
  try {
    const data = JSON.parse(localStorage.getItem(KEY));
    return validReplay(data) ? data : null;
  } catch {
    return null;
  }
}
