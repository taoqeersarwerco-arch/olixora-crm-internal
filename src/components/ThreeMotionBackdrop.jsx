import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { gsap, ScrollTrigger, prefersReducedMotion } from '../lib/motionEngine';

/**
 * Scroll-scrubbed Three.js topographic contour & orbital beacon backdrop.
 * Scrubs bi-directionally ("to and fro") with Lenis + GSAP ScrollTrigger
 * in Hunter Velvet (#1D3B2C), Pumice Ceramic (#E9E4DA), and Vermilion Volt (#FF4A1C).
 */
export default function ThreeMotionBackdrop({ className = '', variant = 'ridge' }) {
  const containerRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || typeof window === 'undefined' || prefersReducedMotion()) return undefined;

    let renderer;
    let frameId = 0;
    let isVisible = true;
    let pointerX = 0;
    let pointerY = 0;

    try {
      const width = container.clientWidth || 600;
      const height = container.clientHeight || 180;

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
      camera.position.set(0, 1.4, 5.8);

      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
      renderer.setSize(width, height);
      container.appendChild(renderer.domElement);

      const group = new THREE.Group();
      scene.add(group);

      // Architectural topographic wireframe plane
      const planeGeo = new THREE.PlaneGeometry(11, 4.5, 28, 12);
      const posAttr = planeGeo.attributes.position;
      for (let i = 0; i < posAttr.count; i += 1) {
        const x = posAttr.getX(i);
        const y = posAttr.getY(i);
        const ridge =
          Math.sin(x * 0.75) * Math.cos(y * 0.9) * 0.52 +
          Math.sin(x * 1.45 + y * 0.8) * 0.18;
        posAttr.setZ(i, ridge);
      }
      planeGeo.computeVertexNormals();

      const wireMat = new THREE.MeshBasicMaterial({
        color: variant === 'dark' ? '#E9E4DA' : '#1D3B2C',
        wireframe: true,
        transparent: true,
        opacity: variant === 'dark' ? 0.18 : 0.11,
      });
      const ridgeMesh = new THREE.Mesh(planeGeo, wireMat);
      ridgeMesh.rotation.x = -Math.PI / 2.6;
      ridgeMesh.position.y = -0.35;
      group.add(ridgeMesh);

      // Vermilion Volt orbital beacon ring
      const ringGeo = new THREE.TorusGeometry(1.15, 0.014, 12, 64);
      const ringMat = new THREE.MeshBasicMaterial({
        color: '#FF4A1C',
        transparent: true,
        opacity: variant === 'dark' ? 0.45 : 0.34,
      });
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.position.set(2.4, 0.4, -0.6);
      ringMesh.rotation.x = 0.85;
      group.add(ringMesh);

      // Subtle Hunter Velvet / Pumice particle dust
      const count = 42;
      const pPos = new Float32Array(count * 3);
      const pCol = new Float32Array(count * 3);
      const velvet = new THREE.Color(variant === 'dark' ? '#E9E4DA' : '#1D3B2C');
      const volt = new THREE.Color('#FF4A1C');

      for (let i = 0; i < count; i += 1) {
        pPos[i * 3] = (Math.random() - 0.5) * 9.5;
        pPos[i * 3 + 1] = (Math.random() - 0.5) * 2.8;
        pPos[i * 3 + 2] = (Math.random() - 0.5) * 3.0;
        const c = i % 5 === 0 ? volt : velvet;
        pCol[i * 3] = c.r;
        pCol[i * 3 + 1] = c.g;
        pCol[i * 3 + 2] = c.b;
      }

      const pGeo = new THREE.BufferGeometry();
      pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
      pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
      const pMat = new THREE.PointsMaterial({
        size: 0.06,
        vertexColors: true,
        transparent: true,
        opacity: 0.65,
      });
      const particles = new THREE.Points(pGeo, pMat);
      group.add(particles);

      // GSAP ScrollTrigger bi-directional ("to and fro") scrub
      const scrubState = { progress: 0 };
      const ctx = gsap.context(() => {
        gsap.to(scrubState, {
          progress: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: document.body,
            start: 'top top',
            end: 'bottom bottom',
            scrub: 0.85,
          },
        });
      });

      const onPointerMove = (e) => {
        pointerX = (e.clientX / window.innerWidth - 0.5) * 0.35;
        pointerY = (e.clientY / window.innerHeight - 0.5) * 0.2;
      };
      window.addEventListener('pointermove', onPointerMove, { passive: true });

      const io = new IntersectionObserver(
        ([entry]) => {
          isVisible = entry.isIntersecting;
        },
        { threshold: 0.01 }
      );
      io.observe(container);

      const handleResize = () => {
        if (!container || !renderer) return;
        const w = container.clientWidth || 600;
        const h = container.clientHeight || 180;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      };
      window.addEventListener('resize', handleResize, { passive: true });

      let t = 0;
      const animate = () => {
        frameId = window.requestAnimationFrame(animate);
        if (!isVisible) return;
        t += 0.008;

        const p = scrubState.progress;
        group.rotation.y += ((p * 0.55 + pointerX) - group.rotation.y) * 0.08;
        group.rotation.x += ((-p * 0.18 + pointerY) - group.rotation.x) * 0.08;
        ringMesh.rotation.z = t * 0.4 + p * Math.PI * 1.4;
        ringMesh.position.y = 0.35 + Math.sin(t * 1.2) * 0.08 - p * 0.35;
        particles.rotation.y = t * 0.08 + p * 0.45;
        camera.position.z = 5.8 - p * 0.7;

        renderer.render(scene, camera);
      };
      animate();

      return () => {
        ctx.revert();
        io.disconnect();
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('resize', handleResize);
        if (frameId) window.cancelAnimationFrame(frameId);
        planeGeo.dispose();
        wireMat.dispose();
        ringGeo.dispose();
        ringMat.dispose();
        pGeo.dispose();
        pMat.dispose();
        renderer.forceContextLoss?.();
        renderer.dispose();
        if (renderer.domElement && renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      };
    } catch {
      return undefined;
    }
  }, [variant]);

  return (
    <div
      ref={containerRef}
      className={`pointer-events-none overflow-hidden ${className}`}
      aria-hidden="true"
    />
  );
}
