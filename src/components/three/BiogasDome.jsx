import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

/**
 * 3D Biogas dome — a hemisphere with a metallic green/gray look.
 * Gently rotates and breathes.
 */
export default function BiogasDome({ scale = 1 }) {
  const groupRef = useRef();
  const domeRef = useRef();

  // Create dome geometry (upper hemisphere)
  const domeGeo = useMemo(() => {
    return new THREE.SphereGeometry(1.5, 64, 32, 0, Math.PI * 2, 0, Math.PI / 2);
  }, []);

  // Base cylinder
  const baseGeo = useMemo(() => {
    return new THREE.CylinderGeometry(1.5, 1.6, 0.5, 64);
  }, []);

  // Pipe
  const pipeGeo = useMemo(() => {
    return new THREE.CylinderGeometry(0.08, 0.08, 0.8, 16);
  }, []);

  useFrame((state) => {
    if (!groupRef.current) return;
    const t = state.clock.elapsedTime;
    groupRef.current.rotation.y = t * 0.1;
    // Breathing effect
    const breathe = 1 + Math.sin(t * 1.5) * 0.01;
    groupRef.current.scale.setScalar(scale * breathe);
  });

  return (
    <group ref={groupRef} position={[0, -0.3, 0]}>
      {/* Dome */}
      <mesh geometry={domeGeo} ref={domeRef}>
        <meshStandardMaterial
          color="#2d5a27"
          metalness={0.4}
          roughness={0.3}
          envMapIntensity={1.2}
        />
      </mesh>

      {/* Base tank */}
      <mesh geometry={baseGeo} position={[0, -0.25, 0]}>
        <meshStandardMaterial
          color="#3a3a3a"
          metalness={0.6}
          roughness={0.4}
        />
      </mesh>

      {/* Gas outlet pipe */}
      <mesh geometry={pipeGeo} position={[0, 1.8, 0]}>
        <meshStandardMaterial color="#555" metalness={0.8} roughness={0.2} />
      </mesh>

      {/* Small valve on top */}
      <mesh position={[0, 2.25, 0]}>
        <sphereGeometry args={[0.12, 16, 16]} />
        <meshStandardMaterial color="#e74c3c" metalness={0.5} roughness={0.3} />
      </mesh>

      {/* Glow ring at dome base */}
      <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.48, 1.55, 64]} />
        <meshBasicMaterial color="#7cfc00" transparent opacity={0.5} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}
