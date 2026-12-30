"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { buildFir, makeCloverGeometry, makeFinishes, makeStarGeometry, treeHeight } from "./tree-model";
import type { Ornament, Position } from "@/lib/ornaments";

export type TreeTopper = "clover" | "star";

export type SceneAction = { type: "turn"; direction: number }
  | { type: "reset" | "suggest" }
  | { type: "focus"; position: Position };

type Props = {
  ornaments: Ornament[];
  draft: (Position & Pick<Ornament, "shape" | "color">) | null;
  topper: TreeTopper;
  selected: string | null;
  action: SceneAction | null;
  placing: boolean;
  onPick: (position: Position) => void;
  onRead: (ornament: Ornament) => void;
  onReady: (available: boolean) => void;
};

function glowTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const context = canvas.getContext("2d")!;
  const glow = context.createRadialGradient(32, 32, 0, 32, 32, 32);
  glow.addColorStop(0, "#fffdf2");
  glow.addColorStop(0.13, "#fff2c9");
  glow.addColorStop(0.29, "#ffbd69b0");
  glow.addColorStop(0.59, "#d3823c2b");
  glow.addColorStop(1, "#b6682400");
  context.fillStyle = glow;
  context.fillRect(0, 0, 64, 64);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function view(canvas: HTMLCanvasElement, callbacks: React.RefObject<Props>) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
  renderer.setClearColor(0, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.65));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(33, 1, 0.1, 60);
  const environment = new RoomEnvironment();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const reflection = pmrem.fromScene(environment, 0.025);
  scene.environment = reflection.texture;
  scene.environmentIntensity = 0.86;
  environment.dispose();
  pmrem.dispose();

  scene.add(new THREE.HemisphereLight("#f4efe5", "#263c31", 1.4));
  const key = new THREE.DirectionalLight("#f9f4e3", 2.6);
  key.position.set(-4, 7, 5);
  const rim = new THREE.DirectionalLight("#a9d8bd", 2.6);
  rim.position.set(3, 5, -4);
  const fill = new THREE.DirectionalLight("#d6f1e7", 0.65);
  fill.position.set(3, 2, 5);
  scene.add(key, rim, fill);

  const tree = new THREE.Group();
  scene.add(tree);
  const { foliage, trunk, attachments, bulbs } = buildFir();
  tree.add(foliage, trunk);

  const finishes = makeFinishes();
  const emeraldWithChrome = [finishes.green, finishes.chrome];
  const cloverTopper = new THREE.Mesh(makeCloverGeometry(0.82), emeraldWithChrome);
  cloverTopper.scale.setScalar(0.75);
  const veinPoints: THREE.Vector3[] = [];
  for (const z of [-0.064, 0.064]) {
    for (let leaf = 0; leaf < 4; leaf++) {
      const direction = Math.PI / 4 + leaf * Math.PI / 2;
      veinPoints.push(
        new THREE.Vector3(0, 0, z),
        new THREE.Vector3(Math.cos(direction) * 0.36, Math.sin(direction) * 0.36, z),
      );
    }
  }
  cloverTopper.add(new THREE.LineSegments(
    new THREE.BufferGeometry().setFromPoints(veinPoints),
    new THREE.LineBasicMaterial({ color: "#b9d1b3", transparent: true, opacity: 0.72 }),
  ));
  const starTopper = new THREE.Mesh(makeStarGeometry(), finishes.chrome);
  const topperStand = new THREE.Group();
  topperStand.position.y = treeHeight;
  topperStand.rotation.set(0.035, -0.13, 0.04);
  topperStand.add(cloverTopper, starTopper);
  tree.add(topperStand);

  const platform = new THREE.Mesh(
    new THREE.CylinderGeometry(1.43, 1.51, 0.1, 80),
    new THREE.MeshStandardMaterial({ color: "#28443b", metalness: 0.85, roughness: 0.31 }),
  );
  platform.position.y = -0.02;
  scene.add(platform);

  const glow = glowTexture();
  const bulbMaterial = new THREE.SpriteMaterial({
    map: glow, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending, opacity: 0.9,
  });
  const starGlow = new THREE.Sprite(bulbMaterial);
  starGlow.position.set(-0.034, 0.073, 0.06);
  starGlow.scale.setScalar(0.34);
  starTopper.add(starGlow);
  bulbs.forEach((point, index) => {
    const lamp = new THREE.Sprite(bulbMaterial);
    lamp.position.copy(point);
    lamp.scale.setScalar(0.115 + (index % 5) * 0.024);
    tree.add(lamp);
  });

  const sphere = new THREE.SphereGeometry(0.157, 26, 18);
  const clover = makeCloverGeometry(0.41);
  const ornamentGeometry = { ball: sphere, clover };
  const silverBand = new THREE.TorusGeometry(0.156, 0.008, 8, 32);
  const cap = new THREE.CylinderGeometry(0.045, 0.051, 0.058, 12);
  const thread = new THREE.CylinderGeometry(0.007, 0.007, 0.075, 5);
  const capMaterial = new THREE.MeshStandardMaterial({ color: "#c5a68e", metalness: 0.8, roughness: 0.28 });
  const focusMaterial = new THREE.SpriteMaterial({ map: glow, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending });
  const focus = new THREE.Sprite(focusMaterial);
  focus.scale.setScalar(0.56);
  focus.visible = false;
  tree.add(focus);
  const guestGroup = new THREE.Group();
  tree.add(guestGroup);

  function makeOrnament(point: NonNullable<Props["draft"]>) {
    const group = new THREE.Group();
    group.position.set(point.x, point.y, point.z);

    const body = new THREE.Mesh<THREE.BufferGeometry, THREE.Material | THREE.Material[]>(sphere, finishes.chrome);
    body.position.y = -0.244;
    const band = new THREE.Mesh(silverBand, finishes.chrome);
    band.rotation.x = Math.PI / 2 - 0.18;
    body.add(band);

    function setAppearance(style: NonNullable<Props["draft"]>) {
      body.geometry = ornamentGeometry[style.shape];
      body.material = style.shape === "clover" && style.color === "green"
        ? emeraldWithChrome
        : finishes[style.color];
      body.rotation.y = Math.atan2(style.x, style.z);
      band.visible = style.shape === "ball" && style.color === "green";
    }

    setAppearance(point);
    const top = new THREE.Mesh(cap, capMaterial);
    top.position.y = -0.075;
    const string = new THREE.Mesh(thread, capMaterial);
    string.position.y = -0.027;
    group.add(body, top, string);
    return { group, body, setAppearance };
  }

  const pickables: THREE.Mesh[] = [];
  const byId = new Map<string, ReturnType<typeof makeOrnament>>();
  const swinging = new Map<THREE.Group, number>();
  let preview: ReturnType<typeof makeOrnament> | undefined;
  let desiredAngle = 0.28;
  let angle = desiredAngle;
  let desiredPitch = 0;
  let pitch = 0;
  let aspect = 1;
  let frame = 0;
  let lastFrame: number | undefined;
  let suggestion = 0;
  let width = 0;
  let height = 0;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const ray = new THREE.Raycaster();
  const cursor = new THREE.Vector2();

  function render(now: number) {
    frame = 0;
    const elapsed = Math.min((now - (lastFrame ?? now - 16)) / 1000, 0.05);
    lastFrame = now;
    angle = reduceMotion.matches ? desiredAngle : THREE.MathUtils.damp(angle, desiredAngle, 13, elapsed);
    pitch = reduceMotion.matches ? desiredPitch : THREE.MathUtils.damp(pitch, desiredPitch, 13, elapsed);
    if (Math.abs(desiredAngle - angle) < 0.001) angle = desiredAngle;
    if (Math.abs(desiredPitch - pitch) < 0.001) pitch = desiredPitch;
    tree.rotation.y = angle;

    for (const [group, started] of swinging) {
      const age = Math.max(0, now - started) / 1000;
      if (age >= 1.65 || reduceMotion.matches) {
        group.rotation.z = 0;
        swinging.delete(group);
      } else {
        group.rotation.z = 0.36 * Math.sin(age * 11) * Math.exp(-age * 3);
      }
    }

    const distance = Math.max(11.25, 8.15 / aspect);
    camera.position.set(0, 3.55 + pitch, distance);
    camera.lookAt(0, 2.89, 0);
    renderer.render(scene, camera);
    if (angle !== desiredAngle || pitch !== desiredPitch || swinging.size) invalidate();
    else lastFrame = undefined;
  }

  function invalidate() {
    if (!frame) frame = requestAnimationFrame(render);
  }

  function sway(group: THREE.Group) {
    if (!reduceMotion.matches) swinging.set(group, performance.now());
  }

  const resize = new ResizeObserver(() => {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height) return;
    aspect = width / height;
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    invalidate();
  });
  resize.observe(canvas);

  function cast(event: PointerEvent) {
    if (!width || !height) return;
    const rect = canvas.getBoundingClientRect();
    cursor.set((event.clientX - rect.left) / width * 2 - 1, 1 - (event.clientY - rect.top) / height * 2);
    ray.setFromCamera(cursor, camera);
    const ball = ray.intersectObjects(pickables, false)[0];
    const branch = ray.intersectObject(foliage, false)[0];
    if (ball && (!branch || ball.distance < branch.distance + 0.055)) {
      callbacks.current.onRead(ball.object.userData.ornament as Ornament);
      return;
    }
    if (!branch) return;

    const point = tree.worldToLocal(branch.point.clone());
    const front = new THREE.Vector3(-Math.sin(angle), 0, Math.cos(angle));
    const radius = new THREE.Vector3(point.x, 0, point.z).normalize();
    point.addScaledVector(front, 0.16).addScaledVector(radius, 0.09);
    const radiusAfterOffset = Math.hypot(point.x, point.z);
    if (radiusAfterOffset > 2.44) {
      point.x *= 2.44 / radiusAfterOffset;
      point.z *= 2.44 / radiusAfterOffset;
    }
    point.y = THREE.MathUtils.clamp(point.y, 0.3, 5.4);
    callbacks.current.onPick({ x: point.x, y: point.y, z: point.z });
  }

  let drag: { id: number; x: number; y: number; moved: boolean } | null = null;
  function down(event: PointerEvent) {
    if (drag || !event.isPrimary || event.button !== 0) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false };
    canvas.setPointerCapture(event.pointerId);
  }
  function move(event: PointerEvent) {
    if (!drag || drag.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 6) return;
    drag.moved = true;
    drag.x = event.clientX;
    drag.y = event.clientY;
    desiredAngle += dx * 0.009;
    desiredPitch = THREE.MathUtils.clamp(desiredPitch + dy * 0.012, -1.6, 2.0);
    invalidate();
  }
  function up(event: PointerEvent) {
    if (drag?.id !== event.pointerId) return;
    if (!drag.moved && event.type === "pointerup") cast(event);
    drag = null;
  }
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointercancel", up);
  canvas.addEventListener("lostpointercapture", up);

  function rotateTo(target: number) {
    const delta = Math.atan2(Math.sin(target - angle), Math.cos(target - angle));
    desiredAngle = angle + delta;
  }

  return {
    update({ ornaments, draft, selected, topper }: Props) {
      cloverTopper.visible = topper === "clover";
      starTopper.visible = topper === "star";
      const currentIds = new Set(ornaments.map(({ id }) => id));
      for (const [id, ball] of byId) {
        if (currentIds.has(id)) continue;
        ball.group.removeFromParent();
        swinging.delete(ball.group);
        byId.delete(id);
        pickables.splice(pickables.indexOf(ball.body), 1);
      }
      for (const ornament of ornaments) {
        let ball = byId.get(ornament.id);
        if (!ball) {
          ball = makeOrnament(ornament);
          byId.set(ornament.id, ball);
          guestGroup.add(ball.group);
          pickables.push(ball.body);
          if (Date.now() - Date.parse(ornament.createdAt) < 9000) sway(ball.group);
        }
        ball.body.userData.ornament = ornament;
      }

      if (!draft && preview) {
        swinging.delete(preview.group);
        preview.group.removeFromParent();
        preview = undefined;
      }
      if (draft) {
        if (!preview) {
          preview = makeOrnament(draft);
          guestGroup.add(preview.group);
          sway(preview.group);
        } else {
          const point = preview.group.position;
          if (draft.x !== point.x || draft.y !== point.y || draft.z !== point.z) {
            point.set(draft.x, draft.y, draft.z);
            sway(preview.group);
          }
          preview.setAppearance(draft);
        }
      }
      const highlighted = draft ?? ornaments.find(({ id }) => id === selected);
      focus.visible = Boolean(highlighted);
      if (highlighted) focus.position.set(highlighted.x, highlighted.y - 0.24, highlighted.z);
      invalidate();
    },
    act(action: SceneAction) {
      if (action.type === "turn") desiredAngle += action.direction * Math.PI / 5;
      if (action.type === "reset") {
        rotateTo(0.28);
        desiredPitch = 0;
      }
      if (action.type === "focus") rotateTo(-Math.atan2(action.position.x, action.position.z));
      if (action.type === "suggest") {
        const front = attachments.filter((point) => point.y > 1.15 && point.y < 4.65 &&
          point.x * Math.sin(angle) * -1 + point.z * Math.cos(angle) > 0.62);
        const point = (front[suggestion++ % front.length] ?? attachments[0]).clone();
        point.addScaledVector(new THREE.Vector3(point.x, 0, point.z).normalize(), 0.15);
        callbacks.current.onPick({ x: point.x, y: point.y, z: point.z });
      }
      invalidate();
    },
    dispose() {
      resize.disconnect();
      cancelAnimationFrame(frame);
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
      canvas.removeEventListener("lostpointercapture", up);

      const geometries = new Set<THREE.BufferGeometry>([sphere, clover, silverBand, cap, thread]);
      const materials = new Set<THREE.Material>([...Object.values(finishes), capMaterial]);
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh || object instanceof THREE.Line) geometries.add(object.geometry);
        if (object instanceof THREE.Mesh || object instanceof THREE.Sprite || object instanceof THREE.Line) {
          for (const material of [object.material].flat()) materials.add(material);
        }
      });
      geometries.forEach((geometry) => geometry.dispose());
      materials.forEach((material) => material.dispose());
      glow.dispose();
      reflection.dispose();
      renderer.dispose();
    },
  };
}

export default function TreeScene(props: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const current = useRef(props);
  const engine = useRef<ReturnType<typeof view> | null>(null);
  const { ornaments, draft, selected, action, topper } = props;

  useEffect(() => { current.current = props; }, [props]);

  useEffect(() => {
    if (!canvas.current) return;
    let scene: ReturnType<typeof view>;
    try {
      scene = view(canvas.current, current);
    } catch (error) {
      console.warn("3D tree unavailable", error);
      current.current.onReady(false);
      return;
    }

    engine.current = scene;
    scene.update(current.current);
    current.current.onReady(true);
    return () => {
      scene.dispose();
      engine.current = null;
    };
  }, []);

  useEffect(() => { engine.current?.update(current.current); }, [ornaments, draft, selected, topper]);
  useEffect(() => { if (action) engine.current?.act(action); }, [action]);

  return <canvas ref={canvas} className={props.placing ? "tree-canvas picking" : "tree-canvas"} aria-hidden="true" />;
}
