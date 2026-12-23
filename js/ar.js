// AR w przeglądarce: silnik 8th Wall (działa także w Safari na iPhonie i iPadzie).
import { T } from './lang.js';
import { Pose, Steady, gyro } from './pose.js';
import { Quaternion, Vector3 } from 'three';
let ready;
export const arPossible = () => window.isSecureContext && !!navigator.mediaDevices?.getUserMedia && window.top === window;
export const isMobile = () => /iPhone|iPad|Android/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.userAgent));

export function loadEngine() {
  return ready ??= new Promise((ok, bad) => {
    if (window.XR8) return ok(window.XR8);
    window.addEventListener('xrloaded', () => ok(window.XR8), { once: true });
    const s = document.createElement('script');
    s.src = 'lib/xr/xr.js'; s.async = true; s.dataset.preloadChunks = 'slam';
    s.onerror = () => { ready = null; bad(new Error(T('Nie udało się pobrać silnika AR. Sprawdź internet i spróbuj ponownie.', 'Die AR-Engine konnte nicht geladen werden. Prüfen Sie die Internetverbindung und versuchen Sie es erneut.', 'The AR engine could not be loaded. Check your internet connection and try again.'))); };
    document.head.append(s);
  });
}

// Safari pyta o czujniki ruchu tylko w odpowiedzi na dotknięcie, więc to musi iść pierwsze.
export async function askMotion() {
  for (const E of [window.DeviceMotionEvent, window.DeviceOrientationEvent]) {
    if (E?.requestPermission && await E.requestPermission() !== 'granted')
      throw new Error(T('Bez dostępu do czujników ruchu AR nie zadziała. Zamknij kartę, otwórz ją ponownie i wybierz „Pozwól”.', 'Ohne Zugriff auf die Bewegungssensoren funktioniert AR nicht. Schließen Sie den Tab, öffnen Sie ihn erneut und wählen Sie „Erlauben“.', 'AR does not work without access to the motion sensors. Close the tab, open it again and choose “Allow”.'));
  }
}

export async function startAR({ canvas, onStart, onFrame, onRender, onSize, onStatus, onError }) {
  const XR8 = await loadEngine();
  if (XR8.loadChunk) await XR8.loadChunk('slam');
  XR8.XrController.configure({ disableWorldTracking: false, scale: 'responsive', enableLighting: false });
  const pose = new Pose(), steady = new Steady(), sensor = gyro(), rq = new Quaternion(), rp = new Vector3(); let lastT = 0, st = 'LIMITED', why = 'INITIALIZING', wasOk = false, quality = 1;
  const size = () => {
    const w = innerWidth, h = innerHeight, k = Math.min(devicePixelRatio, 1280 / Math.max(w, h)) * quality;
    const cw = Math.round(w * k), ch = Math.round(h * k);
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
  };
  size();
  XR8.addCameraPipelineModules([
    XR8.GlTextureRenderer.pipelineModule(),
    XR8.XrController.pipelineModule(),
    {
      name: 'ix-kosmos',
      onStart: ({ GLctx, canvasWidth, canvasHeight }) => {
        XR8.XrController.updateCameraProjectionMatrix({ origin: { x: 0, y: 1.4, z: 0 }, facing: { w: 1, x: 0, y: 0, z: 0 } });
        onStart(GLctx, canvasWidth, canvasHeight);
      },
      onUpdate: ({ processCpuResult }) => { size(); const r = processCpuResult?.reality; if (!r?.rotation) return;
        const t = performance.now(), dt = Math.min(.2, lastT ? (t - lastT) / 1000 : .033); lastT = t; rq.copy(r.rotation).normalize(); rp.copy(r.position); const g = sensor();
        pose.update(rq, rp, g, dt, wasOk && why === 'RELOCALIZING' && st !== 'NORMAL'); pose.out(rq, rp); steady.step(rq, rp, g, Math.max(dt, .004));
        onFrame({ rotation: rq, position: rp, intrinsics: r.intrinsics, lost: pose.lost, status: st, reason: why, wasOk }); },
      onRender,
      onCanvasSizeChange: ({ canvasWidth, canvasHeight }) => onSize(canvasWidth, canvasHeight),
      onCameraStatusChange: ({ status }) => onStatus(status),
      onException: e => onError(e),
      listeners: [{ event: 'reality.trackingstatus', process: ({ detail }) => { st = detail.status; why = detail.reason; if (st === 'NORMAL') wasOk = true; } }],
    },
  ]);
  XR8.run({ canvas, webgl2: true, allowedDevices: XR8.XrConfig.device().ANY, cameraConfig: { direction: XR8.XrConfig.camera().BACK },
    glContextConfig: { alpha: true, antialias: true, powerPreference: 'high-performance' } });
  return { pose, quality: q => { quality = q; }, recenter: () => { steady.reset(); pose.reset(); XR8.XrController.recenter(); }, old: () => XR8.XrController.recenter(), stop: () => XR8.stop() };
}
