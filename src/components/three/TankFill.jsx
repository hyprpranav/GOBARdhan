import React, { useRef, useMemo, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

/**
 * 3D Tank fill visualization — a transparent cylinder
 * with a filled liquid portion that animates.
 */
export default function TankFill({ fillPercent = 0 }) {
  const liquidRef = useRef();
  const tankRef = useRef();

  const fill = Math.max(0, Math.min(100, fillPercent));
  const fillHeight = (fill / 100) * 2.0; // max height 2.0
  const yPos = -1.0 + fillHeight / 2;

  // Liquid geometry — dispose old geometry on change to prevent memory leak
  const liquidGeo = useMemo(() => {
    return new THREE.CylinderGeometry(0.68, 0.68, fillHeight || 0.01, 32);
  }, [fillHeight]);

  useEffect(() => {
    return () => { liquidGeo.dispose(); };
  }, [liquidGeo]);

  // Color from blue (low) -> brown/green (high) — slurry colors
  const liquidColor = useMemo(() => {
    if (fill < 30) return '#4a6741';
    if (fill < 70) return '#6b4423';
    return '#8B4513';
  }, [fill]);

  useFrame((state) => {
    if (liquidRef.current) {
      const t = state.clock.elapsedTime;
      // Gentle wobble
      liquidRef.current.position.y = yPos + Math.sin(t * 2) * 0.005;
    }
    if (tankRef.current) {
      tankRef.current.rotation.y = state.clock.elapsedTime * 0.15;
    }
  });

  return (
    <group ref={tankRef}>
      {/* Tank shell — transparent */}
      <mesh>
        <cylinderGeometry args={[0.75, 0.75, 2.2, 32, 1, true]} />
        <meshStandardMaterial
          color="#88aa88"
          transparent
          opacity={0.15}
          side={THREE.DoubleSide}
          metalness={0.3}
          roughness={0.4}
        />
      </mesh>

      {/* Top rim */}
      <mesh position={[0, 1.1, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.72, 0.78, 32]} />
        <meshStandardMaterial color="#555" metalness={0.7} roughness={0.3} side={THREE.DoubleSide} />
      </mesh>

      {/* Bottom cap */}
      <mesh position={[0, -1.1, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.75, 32]} />
        <meshStandardMaterial color="#444" metalness={0.6} roughness={0.3} />
      </mesh>

      {/* Liquid fill */}
      {fillHeight > 0.01 && (
        <mesh ref={liquidRef} geometry={liquidGeo} position={[0, yPos, 0]}>
          <meshStandardMaterial
            color={liquidColor}
            transparent
            opacity={0.85}
            metalness={0.1}
            roughness={0.7}
          />
        </mesh>
      )}

      {/* Fill level markers */}
      {[25, 50, 75].map((level) => (
        <mesh key={level} position={[0.78, -1.0 + (level / 100) * 2.0, 0]}>
          <boxGeometry args={[0.08, 0.01, 0.02]} />
          <meshBasicMaterial color="#aaa" />
        </mesh>
      ))}
    </group>
  );
}
