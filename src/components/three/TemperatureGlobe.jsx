import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

/**
 * 3D Temperature globe — a sphere whose color shifts
 * from blue (cold) to red (hot) based on temperature.
 */
export default function TemperatureGlobe({ temperature = 25, minTemp = 10, maxTemp = 60 }) {
  const globeRef = useRef();
  const haloRef = useRef();

  const pct = Math.max(0, Math.min(1, (temperature - minTemp) / (maxTemp - minTemp)));

  const color = useMemo(() => {
    if (pct < 0.33) {
      return new THREE.Color().lerpColors(new THREE.Color('#2196F3'), new THREE.Color('#4CAF50'), pct / 0.33);
    } else if (pct < 0.66) {
      return new THREE.Color().lerpColors(new THREE.Color('#4CAF50'), new THREE.Color('#FF9800'), (pct - 0.33) / 0.33);
    } else {
      return new THREE.Color().lerpColors(new THREE.Color('#FF9800'), new THREE.Color('#f44336'), (pct - 0.66) / 0.34);
    }
  }, [pct]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (globeRef.current) {
      globeRef.current.rotation.y = t * 0.3;
      globeRef.current.rotation.x = Math.sin(t * 0.5) * 0.1;
    }
    if (haloRef.current) {
      haloRef.current.scale.setScalar(1.15 + Math.sin(t * 2) * 0.03);
      haloRef.current.material.opacity = 0.1 + Math.sin(t * 1.5) * 0.05;
    }
  });

  return (
    <group>
      {/* Main globe */}
      <mesh ref={globeRef}>
        <sphereGeometry args={[0.8, 32, 32]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={0.3}
          metalness={0.2}
          roughness={0.4}
          wireframe={false}
        />
      </mesh>

      {/* Heat halo */}
      <mesh ref={haloRef}>
        <sphereGeometry args={[0.85, 32, 32]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={0.12}
          side={THREE.BackSide}
        />
      </mesh>

      {/* Latitude lines for a globe feel */}
      {[0.2, 0.4, 0.6].map((lat, i) => (
        <mesh key={i} rotation={[Math.PI / 2, 0, 0]}>
          <ringGeometry args={[lat * 0.8 - 0.005, lat * 0.8 + 0.005, 64]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.15} side={THREE.DoubleSide} />
        </mesh>
      ))}
    </group>
  );
}
