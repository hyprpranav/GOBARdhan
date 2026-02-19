import { useEffect, useRef, useState, useCallback } from 'react';
import { ref, onValue } from 'firebase/database';
import { db } from './config';

const DEFAULT_DATA = {
  digestion_percentage: 0,
  digestion_stage: 'Idle',
  tank_fill_percent: 0,
  slurry_temp_inside: 25,
  outer_temp: 25,
  gas_level: 0,
  pressure: 0,
  timestamp: Date.now(),
};

// Connection timeout — if Firebase doesn't respond in 6s, switch to demo
const CONNECTION_TIMEOUT = 6000;

/**
 * Check if Firebase is configured with real credentials.
 */
function isFirebaseConfigured() {
  const url = import.meta.env.VITE_FIREBASE_DATABASE_URL || '';
  return url.length > 0 && !url.includes('YOUR_PROJECT');
}

/**
 * Real-time listener for biogas_data/latest.
 * Falls back to demo mode if Firebase isn't configured or connection times out.
 */
export function useBiogasData() {
  const [data, setData] = useState(DEFAULT_DATA);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState('connecting'); // 'connecting' | 'live' | 'demo'
  const prevJson = useRef('');

  useEffect(() => {
    // If Firebase isn't configured, go straight to demo
    if (!isFirebaseConfigured()) {
      console.log('[GOBARdhan] Firebase not configured — starting demo mode');
      setMode('demo');
      setLoading(false);
      return;
    }

    let timeoutId;
    let settled = false;

    const dbRef = ref(db, 'biogas_data/latest');

    const unsubscribe = onValue(
      dbRef,
      (snapshot) => {
        settled = true;
        clearTimeout(timeoutId);
        const val = snapshot.val();
        if (val) {
          const json = JSON.stringify(val);
          if (json !== prevJson.current) {
            prevJson.current = json;
            setData(val);
          }
          setMode('live');
        } else {
          // Firebase connected but no data at path — use demo
          console.log('[GOBARdhan] No data at biogas_data/latest — starting demo mode');
          setMode('demo');
        }
        setLoading(false);
      },
      (error) => {
        // Firebase error — fall back to demo
        settled = true;
        clearTimeout(timeoutId);
        console.warn('[GOBARdhan] Firebase error:', error.message, '— starting demo mode');
        setMode('demo');
        setLoading(false);
      }
    );

    // Timeout fallback: if Firebase hasn't responded in time, go demo
    timeoutId = setTimeout(() => {
      if (!settled) {
        console.warn('[GOBARdhan] Firebase connection timed out — starting demo mode');
        setMode('demo');
        setLoading(false);
      }
    }, CONNECTION_TIMEOUT);

    return () => {
      clearTimeout(timeoutId);
      unsubscribe();
    };
  }, []);

  return { data, loading, mode, setData };
}

/**
 * Generates realistic simulated biogas data.
 * Called on an interval when in demo mode.
 */
export function generateDemoData(prev) {
  const now = Date.now();

  // Smooth random walk
  const walk = (val, min, max, step) => {
    const delta = (Math.random() - 0.48) * step; // slight upward bias
    return Math.round(Math.max(min, Math.min(max, val + delta)) * 10) / 10;
  };

  const digestion = walk(prev.digestion_percentage, 5, 95, 2.5);
  let stage = 'Idle';
  if (digestion < 10) stage = 'Loading';
  else if (digestion < 30) stage = 'Hydrolysis';
  else if (digestion < 55) stage = 'Acidogenesis';
  else if (digestion < 75) stage = 'Acetogenesis';
  else if (digestion < 95) stage = 'Methanogenesis';
  else stage = 'Complete';

  return {
    digestion_percentage: digestion,
    digestion_stage: stage,
    tank_fill_percent: walk(prev.tank_fill_percent, 10, 90, 1.5),
    slurry_temp_inside: walk(prev.slurry_temp_inside, 28, 52, 0.8),
    outer_temp: walk(prev.outer_temp, 18, 38, 0.4),
    gas_level: Math.round(walk(prev.gas_level, 100, 650, 30)),
    pressure: Math.round(walk(prev.pressure, 0.3, 1.4, 0.06) * 100) / 100,
    timestamp: now,
  };
}
