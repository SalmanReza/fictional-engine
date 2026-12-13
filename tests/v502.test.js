/* v5.0.2: yellow Nafl in both themes, gold Fard star with a silver 5, NASA planets, Open-Meteo hours. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { figureSvg } from '../src/progress-figure.js';
import { siPlanetMarkup } from '../src/sky-instrument.js';
import { PLANETS, precisePlanetSky, planetEquatorial } from '../src/planets.js';
import { normalizeWeather, weatherNow, windArrowHtml, localToMs } from '../src/weather.js';
import { readText } from './helpers/read-text.js';

const css = readText('../src/styles.css', import.meta.url);
const app = readText('../src/app.js', import.meta.url);

test('v5.0.2 the Nafl key is yellow in the light theme and the dark theme', () => {
  assert.match(css, /body\[data-mode="light"\] \.legend-dot\.nafl \{[^}]*background-color: var\(--ring-nafl\)/);
  assert.match(css, /body \.progress-legend \.legend-dot\.nafl \{[^}]*background-color: var\(--ring-nafl\)/);
  assert.match(css, /--ring-nafl: #E8C200;/);
  assert.doesNotMatch(css, /body\[data-mode="light"\] \.legend-dot\.nafl \{[^}]*background-color: var\(--layer-nafl\)/);
});

test('v5.0.2 a finished Fard star is shining gold and the 5 is silver', () => {
  const svg = figureSvg({ fard: [true, true, true, true, true], sunnah: [false], nafl: [], voluntary: [], seasonal: [] });
  assert.match(svg, /id="pfGoldShine"/);
  assert.match(svg, /id="pfGoldSheen"/);
  assert.match(svg, /fard-disc/);
  assert.match(css, /\.pf\.pf-v307\.fard-disc \.pf-disc \{ fill: url\(#pfGoldShine\)/);
  assert.match(css, /\.pf\.pf-v307\.fard-disc \.pf-seg\.fard \{ fill: url\(#pfGoldShine\)/);
  assert.match(css, /\.progress-visual\.disc-done \.progress-core-label \.core-of \{[^}]*background-clip: text/);
  assert.match(app, /class="core-of"/);
});

test('v5.0.2 planets are NASA photographs, and the plate uses the ephemeris frame when the kernel is loaded', () => {
  for (const name of PLANETS) {
    const mark = siPlanetMarkup(name, name);
    assert.match(mark, new RegExp(`sky/${name}\\.png`));
    assert.match(mark, /data-tip="planet"/);
    assert.doesNotMatch(mark, /si-planet-dot/);
  }
  assert.match(siPlanetMarkup('saturn', 'Saturn'), /si-saturn-photo/);
  assert.equal(precisePlanetSky('venus', new Date('2026-12-13T12:00:00Z'), 23.85, 90.26), null);
  const kep = planetEquatorial('saturn', new Date('2026-12-06T19:30:00+06:00'));
  assert.ok(kep.dist > 8 && kep.dist < 10);
  assert.match(app, /precisePlanetSky\(name, date, state\.lat, state\.lon\)/);
  assert.match(app, /paintPlanetGlobes\(g\)/);
});

test('v5.0.2 weather keeps a live gap from falling blank, and the wind is drawn', () => {
  const json = {
    utc_offset_seconds: 21600,
    current: { time: '2026-12-13T17:00', temperature_2m: 20.8, is_day: true, weather_code: 1, precipitation: null },
    hourly: {
      time: ['2026-12-13T17:00'],
      temperature_2m: [20.8],
      precipitation: [1.2],
      is_day: [1],
      wind_direction_10m: [167],
      wind_speed_10m: [2.4]
    },
    daily: { time: ['2026-12-13'], weather_code: [1], temperature_2m_max: [22], temperature_2m_min: [18] }
  };
  const cache = normalizeWeather(json, { lat: 23.85, lon: 90.26, fetchedAt: Date.parse('2026-12-13T11:00:00Z') });
  assert.equal(cache.current.day, true);
  assert.equal(cache.hourly[0].day, true);
  const view = weatherNow(cache, Date.parse('2026-12-13T11:02:00Z'), { online: true });
  assert.equal(view.mode, 'live');
  assert.equal(view.now.precip, 1.2);
  assert.equal(view.now.windDir, 167);
  const night = normalizeWeather({
    utc_offset_seconds: 21600,
    current: { time: '2026-12-13T17:00', temperature_2m: 20.8, weather_code: 1, precipitation: null },
    hourly: { time: ['2026-12-13T17:00'], temperature_2m: [20.8], precipitation: [0], is_day: [0], wind_direction_10m: [0] },
    daily: { time: ['2026-12-13'] }
  }, { lat: 23.85, lon: 90.26, fetchedAt: Date.parse('2026-12-13T11:00:00Z') });
  assert.equal(night.current.day, null);
  assert.equal(weatherNow(night, Date.parse('2026-12-13T11:02:00Z'), { online: true }).now.day, false);
  const placeMs = localToMs('2026-12-13T17:00', 21600);
  assert.equal(new Date(placeMs + 21600 * 1000).getUTCHours(), 17);
  const arrow = windArrowHtml(0);
  assert.match(arrow, /rotate\(180\.0deg\)/);
  assert.equal(windArrowHtml(null), '');
  assert.match(app, /weatherPlaceDate/);
});
