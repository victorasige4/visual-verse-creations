"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

export type BackgroundCubesGridProps = {
  className?: string;
  cellSize?: number;
  gap?: number;
  topColor?: string;
  leftColor?: string;
  rightColor?: string;
  amplitude?: number;
  speed?: number;
  idleRipples?: boolean;
  glowColor?: string;
};

export function BackgroundCubesGrid({
  className,
  cellSize = 54,
  gap = 0.12,
  topColor = "#b8eee4",
  leftColor = "#2ec4b6",
  rightColor = "#087b80",
  amplitude = 0.52,
  speed = 2.2,
  idleRipples = true,
  glowColor = "#79f0dc",
}: BackgroundCubesGridProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
    camera.position.set(0, 12, 18);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "low-power" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.className = "vv-cubes-canvas";
    renderer.domElement.setAttribute("aria-hidden", "true");
    host.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 2.1));
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.3);
    keyLight.position.set(-5, 12, 8);
    scene.add(keyLight);
    const rimLight = new THREE.PointLight(new THREE.Color(glowColor), 7, 28);
    rimLight.position.set(0, 5, 0);
    scene.add(rimLight);

    const count = Math.max(9, Math.min(23, Math.round(host.clientWidth / cellSize) + 8));
    const spacing = 1 + gap;
    const geometry = new THREE.BoxGeometry(0.94, 0.94, 0.94);
    const materials = [
      new THREE.MeshStandardMaterial({ color: rightColor, roughness: 0.62, metalness: 0.08 }),
      new THREE.MeshStandardMaterial({ color: leftColor, roughness: 0.58, metalness: 0.08 }),
      new THREE.MeshStandardMaterial({ color: topColor, roughness: 0.48, metalness: 0.04 }),
      new THREE.MeshStandardMaterial({ color: rightColor, roughness: 0.7 }),
      new THREE.MeshStandardMaterial({ color: leftColor, roughness: 0.62 }),
      new THREE.MeshStandardMaterial({ color: rightColor, roughness: 0.62 }),
    ];
    const cubes = new THREE.InstancedMesh(geometry, materials, count * count);
    cubes.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(cubes);

    const dummy = new THREE.Object3D();
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2(2, 2);
    const hit = new THREE.Vector3();
    const floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    let pointerWorld: THREE.Vector2 | null = null;
    let lastPointerAt = 0;
    let frame = 0;
    let running = true;
    const startedAt = performance.now();

    const resize = () => {
      const width = Math.max(1, host.clientWidth);
      const height = Math.max(1, host.clientHeight);
      camera.aspect = width / height;
      camera.position.x = 0;
      camera.position.y = width < 600 ? 15 : 12;
      camera.position.z = width < 600 ? 22 : 18;
      camera.lookAt(0, 0, 0);
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    resize();

    const onPointerMove = (event: PointerEvent) => {
      const rect = host.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) return;
      pointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
      raycaster.setFromCamera(pointer, camera);
      if (raycaster.ray.intersectPlane(floor, hit)) {
        pointerWorld = new THREE.Vector2(hit.x, hit.z);
        lastPointerAt = performance.now();
      }
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    const animate = (now: number) => {
      if (!running) return;
      const elapsed = (now - startedAt) / 1000;
      const idleElapsed = (now - lastPointerAt) / 1000;
      const centerX = pointerWorld?.x ?? Math.sin(elapsed * 0.19) * 2.5;
      const centerZ = pointerWorld?.y ?? Math.cos(elapsed * 0.16) * 2.5;
      const active = pointerWorld !== null && idleElapsed < 2.6;
      const idleWave = idleRipples && !active ? Math.sin(elapsed * 1.2) * 0.65 : 0;
      let index = 0;
      for (let z = 0; z < count; z++) {
        for (let x = 0; x < count; x++) {
          const px = (x - (count - 1) / 2) * spacing;
          const pz = (z - (count - 1) / 2) * spacing;
          const dx = px - centerX;
          const dz = pz - centerZ;
          const distance = Math.sqrt(dx * dx + dz * dz);
          const wave = active
            ? Math.sin(distance * 2.7 - elapsed * speed * 2.3) * Math.exp(-distance * 0.29) * amplitude
            : idleWave * Math.sin(distance * 1.25 - elapsed * 2.1) * Math.exp(-distance * 0.2) * amplitude * 0.65;
          const height = reduceMotion ? 0 : wave;
          const cubeHeight = 0.82 + Math.max(0, height) * 0.48;
          dummy.position.set(px, height * 0.55 + cubeHeight / 2 - 0.38, pz);
          dummy.scale.set(1, cubeHeight, 1);
          dummy.rotation.y = 0;
          dummy.updateMatrix();
          cubes.setMatrixAt(index++, dummy.matrix);
        }
      }
      cubes.instanceMatrix.needsUpdate = true;
      renderer.render(scene, camera);
      if (!reduceMotion) frame = requestAnimationFrame(animate);
    };

    if (reduceMotion) {
      animate(performance.now());
    } else {
      frame = requestAnimationFrame(animate);
    }

    return () => {
      running = false;
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      geometry.dispose();
      materials.forEach((material) => material.dispose());
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [amplitude, cellSize, gap, glowColor, idleRipples, leftColor, reduceMotion, rightColor, speed, topColor]);

  return <div ref={hostRef} className={cn("vv-background-cubes-grid", className)} aria-hidden="true" />;
}

export default BackgroundCubesGrid;
