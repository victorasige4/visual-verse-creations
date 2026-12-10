"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

export type BackgroundCubesGridProps = {
  className?: string;
  variant?: "isometric" | "perspective";
  cellSize?: number;
  gap?: number;
  topColor?: string;
  leftColor?: string;
  rightColor?: string;
  amplitude?: number;
  speed?: number;
  damping?: number;
  idleDelay?: number;
  glowColor?: string;
  glow?: number;
  gridSize?: number;
  baseColor?: string;
  waveColor?: string;
  backgroundColor?: string;
  tilt?: number;
};

/**
 * Aceternity-style Background Cubes Grid.
 * The default isometric variant uses an orthographic camera: the field stays
 * flat and evenly scaled, while individual cubes rise and ripple under the
 * pointer. Perspective is available as an explicit opt-in variant.
 */
export function BackgroundCubesGrid({
  className,
  variant = "isometric",
  cellSize = 150,
  gap = 0.025,
  topColor = "#fafaf9",
  leftColor = "#e7e5e4",
  rightColor = "#d6d3d1",
  amplitude = 0.7,
  speed = 7,
  damping = 0.08,
  idleDelay = 1.5,
  glowColor = "#a8a29e",
  glow = 0.5,
  gridSize = 44,
  baseColor = "#2a2a30",
  waveColor = "#ff6a2b",
  backgroundColor = "#0b0b0d",
  tilt = 0.7,
}: BackgroundCubesGridProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const scene = new THREE.Scene();
    const isometricCamera = variant === "isometric";
    const camera: THREE.OrthographicCamera | THREE.PerspectiveCamera =
      isometricCamera
        ? new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 160)
        : new THREE.PerspectiveCamera(38, 1, 0.1, 160);

    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: "low-power",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.className = "vv-aceternity-cubes-canvas";
    renderer.domElement.setAttribute("aria-hidden", "true");
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.pointerEvents = "none";
    host.appendChild(renderer.domElement);

    const ambient = new THREE.AmbientLight(0xffffff, 1.75);
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.1);
    keyLight.position.set(-6, 14, 9);
    scene.add(ambient, keyLight);

    const lightColor = isometricCamera ? glowColor : waveColor;
    const glowLight = new THREE.PointLight(
      new THREE.Color(lightColor),
      Math.max(0, glow) * 2.2,
      25,
    );
    glowLight.position.set(0, 5, 0);
    scene.add(glowLight);

    if (!isometricCamera) {
      scene.background = new THREE.Color(backgroundColor);
      scene.fog = new THREE.Fog(backgroundColor, 18, 58);
    }

    const sideLeft = new THREE.MeshStandardMaterial({
      color: isometricCamera ? leftColor : baseColor,
      roughness: 0.55,
      metalness: 0.04,
    });
    const sideRight = new THREE.MeshStandardMaterial({
      color: isometricCamera ? rightColor : baseColor,
      roughness: 0.58,
      metalness: 0.04,
    });
    const top = new THREE.MeshStandardMaterial({
      color: isometricCamera ? topColor : baseColor,
      roughness: 0.42,
      metalness: 0.05,
      emissive: new THREE.Color(isometricCamera ? glowColor : waveColor),
      emissiveIntensity: Math.max(0, glow) * 0.12,
    });
    const underside = new THREE.MeshStandardMaterial({
      color: isometricCamera ? rightColor : baseColor,
      roughness: 0.65,
    });
    const materials: THREE.Material[] = [
      sideRight, sideLeft, top, underside, sideRight, sideLeft,
    ];

    const dummy = new THREE.Object3D();
    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2(2, 2);
    const hit = new THREE.Vector3();
    const floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const pointerWorld = new THREE.Vector2();
    let pointerInside = false;
    let pointerEnergy = 0;
    let lastPointerAt = performance.now();
    const startedAt = performance.now();
    let lastFrameAt = 0;
    let frame = 0;
    let running = false;
    let visible = false;
    let width = 1;
    let height = 1;
    let viewWidth = 1;
    let viewHeight = 1;
    let columns = 0;
    let rows = 0;
    let spacing = 1 + Math.max(0, gap);
    let cubeGeometry: THREE.BoxGeometry | null = null;
    let cubes: THREE.InstancedMesh | null = null;

    const buildGrid = () => {
      if (cubes) {
        scene.remove(cubes);
        cubes.dispose();
        cubes = null;
      }
      cubeGeometry?.dispose();

      if (isometricCamera) {
        columns = Math.max(7, Math.ceil(width / Math.max(48, cellSize)) + 8);
        viewWidth = columns * spacing;
        viewHeight = viewWidth * (height / width);
        rows = Math.max(
          8,
          Math.ceil(viewHeight / (Math.SQRT1_2 * spacing)) + 8,
        );
        const ortho = camera as THREE.OrthographicCamera;
        ortho.left = -viewWidth / 2;
        ortho.right = viewWidth / 2;
        ortho.top = viewHeight / 2;
        ortho.bottom = -viewHeight / 2;
        ortho.near = 0.1;
        ortho.far = 160;
        ortho.position.set(0, 28, 28);
        ortho.lookAt(0, 0, 0);
        ortho.updateProjectionMatrix();
      } else {
        columns = Math.max(8, Math.min(64, Math.round(gridSize)));
        rows = columns;
        viewWidth = columns * spacing;
        viewHeight = viewWidth / Math.max(0.1, width / height);
        const perspective = camera as THREE.PerspectiveCamera;
        perspective.aspect = width / height;
        perspective.position.set(
          0,
          Math.max(8, 28 * Math.sin(Math.min(1.2, Math.max(0.1, tilt)))),
          Math.max(12, 28 * Math.cos(Math.min(1.2, Math.max(0.1, tilt)))),
        );
        perspective.lookAt(0, 0, 0);
        perspective.updateProjectionMatrix();
      }

      cubeGeometry = new THREE.BoxGeometry(0.94, 0.94, 0.94);
      cubes = new THREE.InstancedMesh(
        cubeGeometry,
        materials,
        columns * rows,
      );
      cubes.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      cubes.frustumCulled = false;
      scene.add(cubes);
    };

    const resize = () => {
      const rect = host.getBoundingClientRect();
      width = Math.max(1, Math.round(rect.width));
      height = Math.max(1, Math.round(rect.height));
      renderer.setSize(width, height, false);
      buildGrid();
      draw(performance.now());
    };

    const draw = (now: number) => {
      if (!cubes) return;
      const elapsed = (now - startedAt) / 1000;
      const idleSeconds = (now - lastPointerAt) / 1000;
      const hasPointerWave = pointerEnergy > 0.008;
      const idleWaveActive = !hasPointerWave && idleSeconds >= idleDelay;
      const idleStrength = idleRipples && idleWaveActive ? 0.24 : 0;
      const centerX = hasPointerWave
        ? pointerWorld.x
        : Math.sin(elapsed * 0.34) * Math.max(1, viewWidth * 0.22);
      const centerZ = hasPointerWave
        ? pointerWorld.y
        : Math.cos(elapsed * 0.29) * Math.max(1, rows * spacing * 0.12);
      const strength = hasPointerWave ? pointerEnergy : idleStrength;

      glowLight.position.set(centerX, 4.8, centerZ);
      let index = 0;

      for (let z = 0; z < rows; z += 1) {
        for (let x = 0; x < columns; x += 1) {
          const px = (x - (columns - 1) / 2) * spacing;
          const pz = (z - (rows - 1) / 2) * spacing;
          const dx = px - centerX;
          const dz = pz - centerZ;
          const distance = Math.hypot(dx, dz);
          const wave = strength > 0
            ? Math.sin(distance * 2.55 - elapsed * speed) *
              Math.exp(-distance * 0.235) *
              amplitude *
              strength
            : 0;
          const cubeHeight = Math.max(0.2, 0.76 + wave * 0.48);
          dummy.position.set(px, cubeHeight / 2 + Math.max(0, wave) * 0.12, pz);
          dummy.scale.set(0.94, cubeHeight, 0.94);
          dummy.rotation.set(0, 0, 0);
          dummy.updateMatrix();
          cubes.setMatrixAt(index, dummy.matrix);
          index += 1;
        }
      }

      cubes.instanceMatrix.needsUpdate = true;
      renderer.render(scene, camera);
    };

    const stop = () => {
      running = false;
      if (frame) window.cancelAnimationFrame(frame);
      frame = 0;
    };

    const animate = (now: number) => {
      frame = 0;
      if (!running || !visible || document.hidden) return;

      const delta = lastFrameAt
        ? Math.min(0.08, Math.max(0, (now - lastFrameAt) / 1000))
        : 1 / 30;
      lastFrameAt = now;

      if (!pointerInside && pointerEnergy > 0) {
        // Aceternity's damping value is the energy retained per second.
        pointerEnergy *= Math.pow(Math.max(0.001, damping), delta);
      }

      if (now - (animate as unknown as { lastDraw?: number }).lastDraw! < 30) {
        frame = window.requestAnimationFrame(animate);
        return;
      }
      (animate as unknown as { lastDraw?: number }).lastDraw = now;
      draw(now);
      frame = window.requestAnimationFrame(animate);
    };

    const start = () => {
      if (running || reduceMotion || !visible || document.hidden) return;
      running = true;
      lastFrameAt = 0;
      frame = window.requestAnimationFrame(animate);
    };

    const handlePointer = (event: PointerEvent) => {
      const rect = host.getBoundingClientRect();
      const inside =
        event.clientX >= rect.left &&
        event.clientX <= rect.right &&
        event.clientY >= rect.top &&
        event.clientY <= rect.bottom;

      pointerInside = inside;
      if (!inside) {
        start();
        return;
      }

      ndc.set(
        ((event.clientX - rect.left) / rect.width) * 2 - 1,
        -((event.clientY - rect.top) / rect.height) * 2 + 1,
      );
      raycaster.setFromCamera(ndc, camera);
      if (raycaster.ray.intersectPlane(floor, hit)) {
        pointerWorld.set(hit.x, hit.z);
        pointerEnergy = 1;
        lastPointerAt = performance.now();
        start();
      }
    };

    const handlePointerEnd = () => {
      pointerInside = false;
    };

    const handleVisibility = () => {
      if (document.hidden) stop();
      else start();
    };

    const handleMotionChange = () => {
      if (reduceMotion) {
        stop();
        draw(performance.now());
      } else {
        start();
      }
    };

    const resizeObserver = "ResizeObserver" in window
      ? new ResizeObserver(resize)
      : null;
    if (resizeObserver) resizeObserver.observe(host);
    else window.addEventListener("resize", resize, { passive: true });

    const intersectionObserver = "IntersectionObserver" in window
      ? new IntersectionObserver((entries) => {
          visible = Boolean(entries[0]?.isIntersecting);
          if (visible) {
            draw(performance.now());
            start();
          } else {
            stop();
          }
        }, { threshold: 0.01 })
      : null;
    if (intersectionObserver) {
      intersectionObserver.observe(host);
    } else {
      visible = true;
    }

    window.addEventListener("pointermove", handlePointer, { passive: true });
    window.addEventListener("pointerdown", handlePointer, { passive: true });
    window.addEventListener("pointerup", handlePointerEnd, { passive: true });
    window.addEventListener("pointercancel", handlePointerEnd, { passive: true });
    window.addEventListener("blur", handlePointerEnd);
    document.addEventListener("visibilitychange", handleVisibility);

    resize();
    if (reduceMotion) draw(performance.now());
    else start();

    return () => {
      stop();
      resizeObserver?.disconnect();
      intersectionObserver?.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", handlePointer);
      window.removeEventListener("pointerdown", handlePointer);
      window.removeEventListener("pointerup", handlePointerEnd);
      window.removeEventListener("pointercancel", handlePointerEnd);
      window.removeEventListener("blur", handlePointerEnd);
      document.removeEventListener("visibilitychange", handleVisibility);
      cubeGeometry?.dispose();
      materials.forEach((material) => material.dispose());
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [
    amplitude, backgroundColor, baseColor, cellSize, damping, gap, glow,
    glowColor, gridSize, idleDelay, idleRipples, leftColor, reduceMotion,
    rightColor, speed, tilt, topColor, variant, waveColor,
  ]);

  return (
    <div
      ref={hostRef}
      className={cn("vv-background-cubes-grid", className)}
      style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
      aria-hidden="true"
    />
  );
}

export default BackgroundCubesGrid;
