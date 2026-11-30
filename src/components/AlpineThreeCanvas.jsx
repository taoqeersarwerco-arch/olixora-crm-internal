import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

/**
 * Lightweight Three.js ambient alpine particle field for the Auth hero panel.
 * Gracefully no-ops if WebGL is unavailable or reduced motion is preferred.
 */
export default function AlpineThreeCanvas() {
  const containerRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || typeof window === 'undefined') return undefined;

    const prefersReduced =
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return undefined;

    let renderer;
    let frameId = 0;

    try {
      const width = container.clientWidth || 480;
      const height = container.clientHeight || 480;

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(55, width / height, 0.1, 100);
      camera.position.z = 5;

      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height);
      container.appendChild(renderer.domElement);

      const count = 90;
      const positions = new Float32Array(count * 3);
      const colors = new Float32Array(count * 3);
      const ivory = new THREE.Color('#E9E4DA');
      const coral = new THREE.Color('#FF4A1C');

      for (let i = 0; i < count; i += 1) {
        positions[i * 3] = (Math.random() - 0.5) * 10;
        positions[i * 3 + 1] = (Math.random() - 0.5) * 8;
        positions[i * 3 + 2] = (Math.random() - 0.5) * 4;

        const c = i % 6 === 0 ? coral : ivory;
        colors[i * 3] = c.r;
        colors[i * 3 + 1] = c.g;
        colors[i * 3 + 2] = c.b;
      }

      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

      const material = new THREE.PointsMaterial({
        size: 0.055,
        vertexColors: true,
        transparent: true,
        opacity: 0.55,
      });

      const points = new THREE.Points(geometry, material);
      scene.add(points);

      const handleResize = () => {
        if (!container || !renderer) return;
        const w = container.clientWidth || 480;
        const h = container.clientHeight || 480;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      };
      window.addEventListener('resize', handleResize, { passive: true });

      const animate = () => {
        points.rotation.y += 0.0008;
        points.rotation.x += 0.0003;
        renderer.render(scene, camera);
        frameId = window.requestAnimationFrame(animate);
      };
      animate();

      return () => {
        window.removeEventListener('resize', handleResize);
        if (frameId) window.cancelAnimationFrame(frameId);
        geometry.dispose();
        material.dispose();
        renderer.dispose();
        if (renderer.domElement && renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      };
    } catch {
      return undefined;
    }
  }, []);

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 pointer-events-none opacity-80"
      aria-hidden="true"
    />
  );
}
