import { useCallback, useEffect, useRef } from "react";
import { useAnimationFrame, useInView, useReducedMotion } from "framer-motion";

// Sprite sheet layout; keep in step with 3d/helicopter.sh.
const FRAMES = 72;
const COLUMNS = 8;
const ROWS = FRAMES / COLUMNS;
const TILT = Math.sin((18 * Math.PI) / 180); // camera looks down by 18 degrees

// Orbits around the pin, in percent of the picture. dir 1 is anticlockwise.
const CRAFT = [
  { radius: 41, height: 25, size: 42, lap: 15, dir: 1, start: -0.9 },
  { radius: 37, height: 46, size: 34, lap: 19, dir: -1, start: 2.5 },
  { radius: 29, height: 7, size: 26, lap: 12, dir: 1, start: 1.9 },
];

const place = (node, craft, seconds) => {
  const angle = craft.start + (craft.dir * seconds * 2 * Math.PI) / craft.lap;
  const away = Math.sin(angle); // 1 = behind the pin, -1 = in front of it
  const heading = (angle * 180) / Math.PI + 90 * craft.dir;
  const turn = Math.round((heading / 360) * FRAMES);
  const frame = ((turn % FRAMES) + FRAMES) % FRAMES;
  const bob = Math.sin(seconds * 1.7 + craft.start * 3) * 0.7;

  node.style.left = `${50 + Math.cos(angle) * craft.radius}%`;
  node.style.top = `${craft.height - away * craft.radius * TILT + bob}%`;
  node.style.transform = `translate(-50%, -50%) scale(${1 - away * 0.16})`;
  node.style.zIndex = away > 0 ? 0 : 2; // the picture itself sits at 1
  node.firstChild.style.backgroundPosition =
    `${((frame % COLUMNS) / (COLUMNS - 1)) * 100}% ` +
    `${(Math.floor(frame / COLUMNS) / (ROWS - 1)) * 100}%`;
};

/** Helicopters circling the GeoRelief pin, passing behind and in front of it. */
const ReliefFlight = ({ children }) => {
  const rootRef = useRef(null);
  const craftRefs = useRef([]);
  const inView = useInView(rootRef);
  const reduced = useReducedMotion();

  const update = useCallback((seconds) => {
    craftRefs.current.forEach((node, i) => node && place(node, CRAFT[i], seconds));
  }, []);

  useEffect(() => update(0), [update]);
  useAnimationFrame((ms) => {
    if (inView && !reduced) update(ms / 1000);
  });

  return (
    <div className={`flight ${inView ? "" : "is-paused"}`} ref={rootRef}>
      {children}
      {CRAFT.map((craft, i) => (
        <div
          key={craft.start}
          className="flight-craft"
          style={{ width: `${craft.size}%` }}
          ref={(node) => {
            craftRefs.current[i] = node;
          }}
        >
          <div className="flight-body" />
          <div className="flight-rotor">
            <span />
          </div>
        </div>
      ))}
    </div>
  );
};

export default ReliefFlight;
