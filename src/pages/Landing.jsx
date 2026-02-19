import React, { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { Environment } from '@react-three/drei';
import { useNavigate } from 'react-router-dom';
import BiogasDome from '../components/three/BiogasDome';
import MethaneParticles from '../components/three/MethaneParticles';
import Logo from '../components/Logo';
import '../styles/landing.css';

export default function Landing() {
  const navigate = useNavigate();

  return (
    <div className="landing">
      {/* 3D Scene — full background */}
      <div className="landing__canvas">
        <Canvas
          camera={{ position: [0, 1.5, 5], fov: 50 }}
          dpr={[1, 1.5]}
          gl={{ antialias: true, alpha: true }}
        >
          <Suspense fallback={null}>
            <ambientLight intensity={0.3} />
            <directionalLight position={[5, 5, 5]} intensity={0.8} color="#fffbe6" />
            <pointLight position={[-3, 2, -3]} intensity={0.4} color="#7cfc00" />
            <pointLight position={[3, -1, 2]} intensity={0.3} color="#2ecc40" />

            <BiogasDome scale={1.1} />
            <MethaneParticles count={50} bounds={5} speed={0.4} />

            <Environment preset="forest" background={false} />
          </Suspense>
        </Canvas>
      </div>

      {/* Overlay UI */}
      <div className="landing__overlay">
        <div className="landing__header">
          <Logo size="3rem" />
          <p className="landing__tagline">
            Intelligent Biogas Monitoring System
          </p>
          <p className="landing__subtitle">
            Real-time digestion analytics • IoT-powered • Clean energy intelligence
          </p>
        </div>

        <div className="landing__cta">
          <button
            className="landing__button"
            onClick={() => navigate('/dashboard')}
          >
            <span className="landing__button-text">Enter Dashboard</span>
            <span className="landing__button-arrow">→</span>
          </button>
        </div>

        <div className="landing__footer">
          <div className="landing__stats">
            <div className="landing__stat">
              <span className="landing__stat-icon">🌿</span>
              <span>Clean Energy</span>
            </div>
            <div className="landing__stat">
              <span className="landing__stat-icon">📡</span>
              <span>IoT Powered</span>
            </div>
            <div className="landing__stat">
              <span className="landing__stat-icon">⚡</span>
              <span>Real-time</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
