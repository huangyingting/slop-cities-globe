// What a phone can take. Its GPU gives up on hundreds of lights at once, and its browser on hundreds of megabytes: found
// on an iPhone by mattiaongit/slop-newyork-mini, whose numbers these follow. `?phone` in the address plays the phone's
// version anywhere, `?full` the computer's on a phone.

const query = new URLSearchParams(typeof location === 'undefined' ? '' : location.search);

function isPhone() {
  if (typeof window === 'undefined' || query.has('full')) return false;
  return query.has('phone') || /iPhone|iPod|Android.+Mobile/i.test(navigator.userAgent)
    || (matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 600);
}

export const PHONE = isPhone();

/** Lights at once, whether the sun casts shadows, MSAA, and how many are out and about */
export const LIMITS = PHONE
  ? { lights: 16, shadows: false, antialias: false, cars: 60, buses: 4, railcars: 3, people: 110, trees: 0.45 }
  : { lights: 256, shadows: true, antialias: true, cars: 200, buses: 12, railcars: 6, people: 480, trees: 1 };
