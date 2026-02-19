import React, { Suspense, useEffect, useRef, useCallback, useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { useNavigate } from 'react-router-dom';
import { useBiogasData, generateDemoData } from '../firebase/useBiogasData';
import { checkAlerts, triggerAlert, THRESHOLDS } from '../firebase/alerts';

import DigestionRing from '../components/three/DigestionRing';
import TankFill from '../components/three/TankFill';
import MethaneParticles from '../components/three/MethaneParticles';
import PressureGauge from '../components/three/PressureGauge';
import TemperatureGlobe from '../components/three/TemperatureGlobe';
import DataCard from '../components/DataCard';
import AlertOverlay from '../components/AlertOverlay';
import Logo from '../components/Logo';
import '../styles/dashboard.css';

// Demo mode update interval (seconds)
const DEMO_INTERVAL = 3000;

export default function Dashboard() {
  const navigate = useNavigate();
  const { data, loading, mode, setData } = useBiogasData();
  const alertTriggered = useRef(false);

  // Demo mode: simulate changing sensor data on interval
  useEffect(() => {
    if (mode !== 'demo') return;
    // Seed initial realistic values
    setData({
      digestion_percentage: 42.5,
      digestion_stage: 'Acidogenesis',
      tank_fill_percent: 55.0,
      slurry_temp_inside: 37.2,
      outer_temp: 28.5,
      gas_level: 380,
      pressure: 0.92,
      timestamp: Date.now(),
    });
    const id = setInterval(() => {
      setData((prev) => generateDemoData(prev));
    }, DEMO_INTERVAL);
    return () => clearInterval(id);
  }, [mode, setData]);

  // Check alerts whenever data changes — memoize to stabilize references
  const { isAlert, reasons } = useMemo(() => checkAlerts(data), [data]);

  useEffect(() => {
    if (isAlert && !alertTriggered.current) {
      alertTriggered.current = true;
      triggerAlert(data, reasons);
    }
    if (!isAlert) {
      alertTriggered.current = false;
    }
  }, [isAlert, data]);

  const formatTime = useCallback((ts) => {
    if (!ts) return '—';
    return new Date(ts).toLocaleString();
  }, []);

  if (loading) {
    return (
      <div className="dashboard__loading">
        <Logo size="2rem" />
        <div className="dashboard__loading-spinner" />
        <p>Connecting to biogas system...</p>
      </div>
    );
  }

  return (
    <div className="dashboard">
      {/* Alert overlay */}
      {isAlert && <AlertOverlay reasons={reasons} />}

      {/* Header */}
      <header className="dashboard__header">
        <button className="dashboard__back" onClick={() => navigate('/')}>
          ← Back
        </button>
        <Logo size="1.5rem" />
        <div className="dashboard__status">
          {mode === 'demo' && <span className="dashboard__demo-badge">DEMO</span>}
          <span className={`dashboard__dot ${isAlert ? 'dashboard__dot--danger' : 'dashboard__dot--ok'}`} />
          <span className="dashboard__stage">{data.digestion_stage}</span>
        </div>
      </header>

      {/* 3D Visualizations Grid */}
      <div className="dashboard__grid">
        {/* Digestion Progress */}
        <div className="dashboard__panel dashboard__panel--digestion">
          <h3 className="dashboard__panel-title">Digestion Progress</h3>
          <div className="dashboard__canvas-wrap">
            <Canvas camera={{ position: [0, 0, 3.5], fov: 45 }} dpr={[1, 1.5]}>
              <Suspense fallback={null}>
                <ambientLight intensity={0.5} />
                <pointLight position={[2, 2, 2]} intensity={0.5} color="#7cfc00" />
                <DigestionRing percentage={data.digestion_percentage} />
              </Suspense>
            </Canvas>
            <div className="dashboard__overlay-value">
              <span className="dashboard__big-number">{data.digestion_percentage.toFixed(0)}</span>
              <span className="dashboard__big-unit">%</span>
            </div>
          </div>
        </div>

        {/* Tank Fill */}
        <div className="dashboard__panel dashboard__panel--tank">
          <h3 className="dashboard__panel-title">Tank Fill Level</h3>
          <div className="dashboard__canvas-wrap">
            <Canvas camera={{ position: [0, 0, 4], fov: 45 }} dpr={[1, 1.5]}>
              <Suspense fallback={null}>
                <ambientLight intensity={0.4} />
                <directionalLight position={[3, 3, 3]} intensity={0.6} />
                <TankFill fillPercent={data.tank_fill_percent} />
              </Suspense>
            </Canvas>
            <div className="dashboard__overlay-value dashboard__overlay-value--bottom">
              <span className="dashboard__big-number">{data.tank_fill_percent.toFixed(0)}</span>
              <span className="dashboard__big-unit">%</span>
            </div>
          </div>
        </div>

        {/* Gas & Particles */}
        <div className="dashboard__panel dashboard__panel--gas">
          <h3 className="dashboard__panel-title">Methane Activity</h3>
          <div className="dashboard__canvas-wrap">
            <Canvas camera={{ position: [0, 0, 4], fov: 45 }} dpr={[1, 1.5]}>
              <Suspense fallback={null}>
                <ambientLight intensity={0.3} />
                <pointLight position={[0, 3, 0]} intensity={0.5} color="#7cfc00" />
                <MethaneParticles
                  count={Math.min(80, Math.max(10, Math.floor(data.gas_level / 10)))}
                  bounds={3}
                  speed={0.2 + (data.gas_level / 1000) * 0.5}
                />
              </Suspense>
            </Canvas>
            <div className="dashboard__overlay-value">
              <span className="dashboard__big-number">{data.gas_level}</span>
              <span className="dashboard__big-unit">ppm</span>
            </div>
          </div>
        </div>

        {/* Pressure Gauge */}
        <div className="dashboard__panel dashboard__panel--pressure">
          <h3 className="dashboard__panel-title">Pressure</h3>
          <div className="dashboard__canvas-wrap">
            <Canvas camera={{ position: [0, 0, 3], fov: 45 }} dpr={[1, 1.5]}>
              <Suspense fallback={null}>
                <ambientLight intensity={0.6} />
                <PressureGauge pressure={data.pressure} maxPressure={2.5} />
              </Suspense>
            </Canvas>
            <div className="dashboard__overlay-value dashboard__overlay-value--bottom">
              <span className="dashboard__big-number">{data.pressure.toFixed(2)}</span>
              <span className="dashboard__big-unit">bar</span>
            </div>
          </div>
        </div>

        {/* Temperature Globe */}
        <div className="dashboard__panel dashboard__panel--temp">
          <h3 className="dashboard__panel-title">Slurry Temperature</h3>
          <div className="dashboard__canvas-wrap">
            <Canvas camera={{ position: [0, 0, 3], fov: 45 }} dpr={[1, 1.5]}>
              <Suspense fallback={null}>
                <ambientLight intensity={0.4} />
                <directionalLight position={[3, 2, 3]} intensity={0.5} />
                <TemperatureGlobe temperature={data.slurry_temp_inside} />
              </Suspense>
            </Canvas>
            <div className="dashboard__overlay-value">
              <span className="dashboard__big-number">{data.slurry_temp_inside.toFixed(1)}</span>
              <span className="dashboard__big-unit">°C</span>
            </div>
          </div>
        </div>
      </div>

      {/* Data Cards */}
      <div className="dashboard__cards">
        <DataCard
          label="Gas Level"
          value={data.gas_level}
          unit=" ppm"
          icon="🔥"
          warning={data.gas_level > THRESHOLDS.gas_level}
        />
        <DataCard
          label="Pressure"
          value={data.pressure}
          unit=" bar"
          icon="🔴"
          warning={data.pressure > THRESHOLDS.pressure}
        />
        <DataCard
          label="Inside Temp"
          value={data.slurry_temp_inside}
          unit="°C"
          icon="🌡️"
          color="#ff9800"
        />
        <DataCard
          label="Outside Temp"
          value={data.outer_temp}
          unit="°C"
          icon="🌤️"
          color="#2196F3"
        />
        <DataCard
          label="Digestion"
          value={data.digestion_percentage}
          unit="%"
          icon="⚗️"
          color="#2ecc40"
        />
        <DataCard
          label="Tank Fill"
          value={data.tank_fill_percent}
          unit="%"
          icon="🛢️"
          color="#8B4513"
        />
      </div>

      {/* Timestamp */}
      <div className="dashboard__timestamp">
        Last updated: {formatTime(data.timestamp)}
      </div>
    </div>
  );
}
