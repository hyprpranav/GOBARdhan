import React, { useRef, useMemo, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

/**
 * 3D Pressure gauge — a dial with a rotating needle.
 */
export default function PressureGauge({ pressure = 0, maxPressure = 2.5 }) {
  const needleRef = useRef();
  const targetAngleRef = useRef(0);

  const pct = Math.min(pressure / maxPressure, 1);
  // Needle angle: from -135 deg to +135 deg (270 degree sweep)
  const targetAngle = (-135 + pct * 270) * (Math.PI / 180);

  // Store target in ref so useFrame always reads latest without re-render dependency
  useEffect(() => {
    targetAngleRef.current = targetAngle;
  }, [targetAngle]);

  // Danger color
  const needleColor = pct > 0.7 ? '#ff3333' : pct > 0.4 ? '#ffaa00' : '#22cc44';

  // Dial markings
  const marks = useMemo(() => {
    const arr = [];
    for (let i = 0; i <= 10; i++) {
      const angle = (-135 + i * 27) * (Math.PI / 180);
      const r = 0.85;
      arr.push({
        x: Math.cos(angle) * r,
        y: Math.sin(angle) * r,
        angle,
        major: i % 5 === 0,
      });
    }
    return arr;
  }, []);

  useFrame(() => {
    if (needleRef.current) {
      // Smooth interpolation toward the ref-stored target
      const current = needleRef.current.rotation.z;
      needleRef.current.rotation.z += (targetAngleRef.current - current) * 0.05;
    }
  });

  return (
    <group>
      {/* Gauge background */}
      <mesh>
        <circleGeometry args={[1, 64]} />
        <meshStandardMaterial color="#1a1a2e" metalness={0.3} roughness={0.6} />
      </mesh>

      {/* Gauge rim */}
      <mesh>
        <ringGeometry args={[0.95, 1.05, 64]} />
        <meshStandardMaterial color="#444" metalness={0.8} roughness={0.2} />
      </mesh>

      {/* Dial marks */}
      {marks.map((m, i) => (
        <mesh key={i} position={[m.x, m.y, 0.01]}>
          <boxGeometry args={[m.major ? 0.06 : 0.03, m.major ? 0.02 : 0.01, 0.01]} />
          <meshBasicMaterial color={m.major ? '#fff' : '#888'} />
        </mesh>
      ))}

      {/* Needle */}
      <group ref={needleRef} position={[0, 0, 0.02]}>
        <mesh position={[0.35, 0, 0]}>
          <boxGeometry args={[0.7, 0.025, 0.02]} />
          <meshStandardMaterial
            color={needleColor}
            emissive={needleColor}
            emissiveIntensity={0.5}
          />
        </mesh>
      </group>

      {/* Center cap */}
      <mesh position={[0, 0, 0.03]}>
        <circleGeometry args={[0.08, 32]} />
        <meshStandardMaterial color="#aaa" metalness={0.9} roughness={0.1} />
      </mesh>
    </group>
  );
}
