/** Directions are indexes into DIRS; -1 means none. */
export const input = {
  held: [], // held direction keys, newest first
  buffered: -1, // last tapped direction, remembered for bufferTime seconds
  bufferTime: 0,
  swipe: -1,
  fire: false,
};
export const wanted = () =>
  input.held.length ? input.held[0] : input.bufferTime > 0 ? input.buffered : input.swipe;
