/**
 * Deterministic Matter.js pre-simulation of the NB3 birch tray drop.
 * Runs once (fixed 240 Hz step), records every body at 120 Hz, and reports first-contact
 * times so the soundtrack can place thuds exactly where bodies land.
 */
import Matter from 'matter-js';
import { BOX, RELEASES, T } from './beats.js';

export const TRAY_Y = 1080; // the tray sits directly below the postcard in world space
const FLOOR = TRAY_Y + 446;
const HZ = 240;

const KICK = {
  postbox: [330, -620, -0.6],
  'soda-can': [-420, -700, 2.2],
  'ticket-crate': [-560, -520, 0.9],
  'paper-pinwheel': [120, -760, -3.2],
  'delivery-bike': [-120, -520, 0.5],
  'enamel-sign': [-160, -420, 0.35],
  moji: [-330, -260, -0.55],
};
/** Moji has already been peeled off by then, so he drops from where he is hovering. */
export const MOJI_HOVER = { x: 1010, y: 612, rot: 0.13, scale: 1.22 };

let cache = null;

export function simulateTray() {
  if (cache) return cache;
  const { Engine, Bodies, Body, Composite, Events } = Matter;
  const engine = Engine.create();
  engine.gravity.scale = 0.0078;
  engine.gravity.y = 1;
  const wall = { isStatic: true, friction: 0.6, restitution: 0.15 };
  Composite.add(engine.world, [
    Bodies.rectangle(960, FLOOR + 100, 2600, 200, wall),
    Bodies.rectangle(64 - 100, TRAY_Y, 200, 1400, wall),
    Bodies.rectangle(1856 + 100, TRAY_Y, 200, 1400, wall),
  ]);
  const t0 = T(4);
  const t1 = T(8);
  const bodies = {};
  const tracks = {};
  const contacts = {};
  const now = { t: t0 };
  Events.on(engine, 'collisionStart', (ev) => {
    for (const p of ev.pairs) {
      for (const b of [p.bodyA, p.bodyB]) {
        const other = b === p.bodyA ? p.bodyB : p.bodyA;
        // a landing: touching the tray itself, or coming to rest on something well below the rim
        const landed = other.isStatic || b.position.y > TRAY_Y + 190;
        if (b.label in BOX && landed && contacts[b.label] === undefined) {
          contacts[b.label] = { t: now.t, x: b.position.x };
        }
      }
    }
  });
  const steps = Math.ceil((t1 - t0) * HZ);
  for (let i = 0; i <= steps; i++) {
    now.t = t0 + i / HZ;
    for (const [id, beat] of RELEASES) {
      if (!bodies[id] && now.t >= T(beat) - 1e-6) {
        const [x, y, w, h] = BOX[id];
        const cx = id === 'moji' ? MOJI_HOVER.x : x + w / 2;
        const cy = id === 'moji' ? MOJI_HOVER.y : y + h / 2;
        const b = Bodies.rectangle(cx, cy, w * 0.9, h * 0.94, {
          label: id,
          friction: 0.55,
          frictionAir: 0.004,
          restitution: 0.26,
          density: 0.001,
          chamfer: { radius: 10 },
          collisionFilter: { group: 0 },
        });
        const [vx, vy, va] = KICK[id];
        if (id === 'moji') Body.setAngle(b, MOJI_HOVER.rot);
        // Matter velocities are px per 16.667 ms base step
        Body.setVelocity(b, { x: vx / 60, y: vy / 60 });
        Body.setAngularVelocity(b, va / 60);
        bodies[id] = b;
        tracks[id] = { start: now.t, f: [] };
        Composite.add(engine.world, b);
      }
    }
    if (i % 2 === 0) {
      for (const id of Object.keys(bodies)) {
        const b = bodies[id];
        tracks[id].f.push([b.position.x, b.position.y, b.angle]);
      }
    }
    Engine.update(engine, 1000 / HZ);
  }
  cache = { tracks, contacts };
  return cache;
}

export function trayPose(id, t) {
  const tr = simulateTray().tracks[id];
  if (!tr || t < tr.start) return null;
  const u = (t - tr.start) * 120;
  const i = Math.min(tr.f.length - 1, Math.floor(u));
  const j = Math.min(tr.f.length - 1, i + 1);
  const k = Math.min(1, u - i);
  const a = tr.f[i];
  const b = tr.f[j];
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
}
