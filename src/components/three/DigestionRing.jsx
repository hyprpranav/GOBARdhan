import React, { useRef, useMemo, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

/**
 * 3D circular digestion progress ring.
 * Renders a torus that fills based on percentage.
 */
export default function DigestionRing({ percentage = 0 }) {
  const ringRef = useRef();
  const glowRef = useRef();

  // Clamp 0-100
  const pct = Math.max(0, Math.min(100, percentage));
  const arc = (pct / 100) * Math.PI * 2;

  // Dispose old geometry on arc change to prevent memory leak
  const geometry = useMemo(() => {
    return new THREE.TorusGeometry(1.2, 0.12, 16, 100, arc || 0.01);
  }, [arc]);

  useEffect(() => {
    return () => { geometry.dispose(); };
  }, [geometry]);

  const bgGeometry = useMemo(() => {
    return new THREE.TorusGeometry(1.2, 0.08, 16, 100);
  }, []);

  useFrame((state) => {
    if (ringRef.current) {
      ringRef.current.rotation.z = -Math.PI / 2; // start from top
    }
    if (glowRef.current) {
      glowRef.current.rotation.z = -Math.PI / 2;
      const t = state.clock.elapsedTime;
      glowRef.current.material.opacity = 0.15 + Math.sin(t * 2) * 0.05;
    }
  });

  // Color from red (0%) -> yellow (50%) -> green (100%)
  const color = pct < 50
    ? new THREE.Color().lerpColors(new THREE.Color('#ff4444'), new THREE.Color('#ffaa00'), pct / 50)
    : new THREE.Color().lerpColors(new THREE.Color('#ffaa00'), new THREE.Color('#22cc44'), (pct - 50) / 50);

  return (
    <group>
      {/* Background ring */}
      <mesh geometry={bgGeometry} rotation={[0, 0, -Math.PI / 2]}>
        <meshBasicMaterial color="#1a3a1a" transparent opacity={0.3} />
      </mesh>

      {/* Progress ring */}
      <mesh ref={ringRef} geometry={geometry}>
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={0.4}
          metalness={0.3}
          roughness={0.5}
        />
      </mesh>

      {/* Glow ring */}
      <mesh ref={glowRef} geometry={geometry}>
        <meshBasicMaterial color={color} transparent opacity={0.2} side={THREE.BackSide} />
      </mesh>

      {/* Center text percentage — rendered as a plane with canvas texture is complex,
          we'll overlay in HTML instead. Just put a small sphere as center indicator */}
      <mesh>
        <sphereGeometry args={[0.15, 16, 16]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={0.6}
          metalness={0.5}
          roughness={0.3}
        />
      </mesh>
    </group>
  );
}
