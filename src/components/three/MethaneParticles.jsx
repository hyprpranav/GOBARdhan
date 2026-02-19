import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

/**
 * Floating methane particles — glowing green/yellow spheres
 * that drift upward and respawn at bottom.
 */
export default function MethaneParticles({ count = 60, bounds = 4, speed = 0.3 }) {
  const meshRef = useRef();
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const particles = useMemo(() => {
    return Array.from({ length: count }, () => ({
      x: (Math.random() - 0.5) * bounds * 2,
      y: (Math.random() - 0.5) * bounds * 2,
      z: (Math.random() - 0.5) * bounds * 2,
      vy: 0.2 + Math.random() * speed,
      scale: 0.03 + Math.random() * 0.06,
      wobble: Math.random() * Math.PI * 2,
      wobbleSpeed: 0.5 + Math.random() * 1.5,
    }));
  }, [count, bounds, speed]);

  useFrame((_, delta) => {
    if (!meshRef.current) return;
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.y += p.vy * delta;
      p.wobble += p.wobbleSpeed * delta;

      if (p.y > bounds) {
        p.y = -bounds;
        p.x = (Math.random() - 0.5) * bounds * 2;
        p.z = (Math.random() - 0.5) * bounds * 2;
      }

      dummy.position.set(
        p.x + Math.sin(p.wobble) * 0.15,
        p.y,
        p.z + Math.cos(p.wobble) * 0.1
      );
      dummy.scale.setScalar(p.scale);
      dummy.updateMatrix();
      meshRef.current.setMatrixAt(i, dummy.matrix);
    }
    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[null, null, count]}>
      <sphereGeometry args={[1, 8, 8]} />
      <meshBasicMaterial color="#7cfc00" transparent opacity={0.6} />
    </instancedMesh>
  );
}
