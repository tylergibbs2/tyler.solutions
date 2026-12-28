// Which day it is. Some holidays keep the same date, some follow a rule, and
// Lunar New Year follows the moon.
// A var, so that modules can also find it on window.
var almanac = (() => {
  const fixed = {
    "1-1": "newyear", "2-14": "valentine", "3-17": "patrick", "4-1": "fools", "5-4": "may4",
    "7-4": "july4", "8-7": "birthday", "10-31": "halloween", "12-24": "christmas",
    "12-25": "christmas", "12-31": "newyear",
  };
  const sin = (degrees) => Math.sin((degrees * Math.PI) / 180);
  // The moment of a new moon as a Julian date, counted from January 2000. After
  // Meeus, Astronomical Algorithms, chapter 49. Good to a minute or two, where
  // the browser's own Chinese calendar can be ten out. That puts it on the
  // wrong day when the moon is new close to midnight, as in 2027 and 2030.
  function newMoon(k) {
    const t = k / 1236.85, e = 1 - 0.002516 * t;
    const sun = 2.5534 + 29.1053567 * k, moon = 201.5643 + 385.81693528 * k + 0.0107582 * t * t;
    const node = 160.7108 + 390.67050284 * k - 0.0016118 * t * t;
    return 2451550.09766 + 29.530588861 * k + 0.00015437 * t * t - 0.0008 -
      0.4072 * sin(moon) + 0.17241 * e * sin(sun) + 0.01608 * sin(2 * moon) + 0.01039 * sin(2 * node) +
      0.00739 * e * sin(moon - sun) - 0.00514 * e * sin(moon + sun) + 0.00208 * sin(2 * sun) -
      0.00111 * sin(moon - 2 * node) - 0.00057 * sin(moon + 2 * node) + 0.00056 * sin(2 * moon + sun) -
      0.00042 * sin(3 * moon) + 0.00042 * sin(sun + 2 * node) + 0.00038 * sin(sun - 2 * node) -
      0.00024 * sin(2 * moon - sun) - 0.00017 * sin(124.7746 - 1.56375588 * k) +
      0.000325 * sin(299.77 + 0.107408 * k) + 0.000165 * sin(251.88 + 0.016321 * k) +
      0.000164 * sin(251.83 + 26.651886 * k) + 0.000126 * sin(349.42 + 36.412478 * k) +
      0.00011 * sin(84.66 + 18.206239 * k);
  }
  // How far the sun has gone round since the spring equinox, in degrees.
  function sunAt(julian) {
    const t = (julian - 2451545) / 36525, m = 357.52911 + 35999.05029 * t;
    const at = 280.46646 + 36000.76983 * t + 1.914602 * sin(m) + 0.019993 * sin(2 * m) +
      0.000289 * sin(3 * m) - 0.00569 - 0.00478 * sin(125.04 - 1934.136 * t);
    return ((at % 360) + 360) % 360;
  }
  // Months begin on the day of the new moon in Beijing, eight hours ahead of UTC.
  const firstDay = (k) => Math.floor(newMoon(k) + 0.5 + 8 / 24);
  const sunOnFirst = (k) => sunAt(firstDay(k) - 0.5 - 8 / 24);
  // The month with the winter solstice in it, when the sun passes 270 degrees.
  function solsticeMonth(year) {
    let k = Math.round((year + 0.97 - 2000) * 12.3685);
    while (sunOnFirst(k) > 270 || sunOnFirst(k) < 180) k--;
    return k;
  }
  // New Year is the second new moon after that one. When thirteen months pass
  // between solstices, the first in which the sun reaches no new twelfth of its
  // way is a leap month, and can come before New Year, as in 2034.
  const years = new Map();
  function lunarNewYear(year) {
    if (!years.has(year)) {
      const winter = solsticeMonth(year - 1);
      const twelfth = (k) => Math.floor(sunOnFirst(k) / 30);
      const leap = solsticeMonth(year) - winter === 13 &&
        [1, 2].some((i) => twelfth(winter + i) === twelfth(winter + i + 1));
      const date = new Date((firstDay(winter + (leap ? 3 : 2)) - 2440588) * 86400000);
      years.set(year, [date.getUTCMonth() + 1, date.getUTCDate()]);
    }
    return years.get(year);
  }
  function holidayOn(date) {
    const year = date.getFullYear(), month = date.getMonth() + 1, day = date.getDate(), weekday = date.getDay();
    // Only ever one at a time. A date of its own comes first, then a day found
    // by a rule, then a season that lasts a while.
    if (fixed[month + "-" + day]) return fixed[month + "-" + day];
    const [lunarMonth, lunarDay] = lunarNewYear(year);
    const since = Math.round((Date.UTC(year, month - 1, day) - Date.UTC(year, lunarMonth - 1, lunarDay)) / 86400000);
    // The celebrations open on New Year's Day and close fourteen days later with
    // the Lantern Festival. Both have fireworks.
    if (since === 0 || since === 14) return "lunar";
    // Chicago dyes the river for the parade, on the last Saturday up to the 17th.
    if (month === 3 && weekday === 6 && day > 10 && day <= 17) return "patrick";
    if (month === 6 && weekday === 0 && day > 23) return "pride";
    // The marathon is on the second Sunday of October.
    if (month === 10 && weekday === 0 && day > 7 && day <= 14) return "marathon";
    if (month === 11 && weekday === 4 && day > 21 && day <= 28) return "thanksgiving";
    if (weekday === 5 && day === 13) return "friday13";
    if (since > 0 && since < 14) return "lanterns";
    return "";
  }
  // The first day of a year on which a holiday falls, at noon.
  function find(name, year) {
    for (let i = 1; i <= 366; i++) {
      const date = new Date(year, 0, i, 12);
      if (date.getFullYear() === year && holidayOn(date) === name) return date;
    }
    return null;
  }
  return { holidayOn, find, lunarNewYear };
})();
