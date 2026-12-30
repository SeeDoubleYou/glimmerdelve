/** Directions are indexes into DIRS; -1 means none. */
export const input = {
  held: [], // held direction keys, newest first
  buffered: -1, // last tapped direction, remembered for bufferTime seconds
  bufferTime: 0,
  heading: -1, // direction Wick keeps following after the key is released, or the last swipe
  fire: false,
};
export const wanted = () =>
  input.held.length ? input.held[0] : input.bufferTime > 0 ? input.buffered : input.heading;
