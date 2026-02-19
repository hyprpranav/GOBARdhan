import { ref, push, serverTimestamp } from 'firebase/database';
import { db } from './config';
import emailjs from '@emailjs/browser';

// Safety thresholds
export const THRESHOLDS = {
  gas_level: 700,    // ppm
  pressure: 1.5,     // bar
};

// EmailJS config — set your IDs in .env
const EMAILJS_SERVICE = import.meta.env.VITE_EMAILJS_SERVICE_ID || 'YOUR_SERVICE_ID';
const EMAILJS_TEMPLATE = import.meta.env.VITE_EMAILJS_TEMPLATE_ID || 'YOUR_TEMPLATE_ID';
const EMAILJS_PUBLIC_KEY = import.meta.env.VITE_EMAILJS_PUBLIC_KEY || 'YOUR_PUBLIC_KEY';

let lastAlertTime = 0;
const ALERT_COOLDOWN = 60_000; // 1 minute between email alerts

/**
 * Check data against thresholds, trigger alerts if needed.
 * Returns { isAlert, reasons[] }
 */
export function checkAlerts(data) {
  const reasons = [];

  if (data.gas_level > THRESHOLDS.gas_level) {
    reasons.push(`Gas level critical: ${data.gas_level} ppm (threshold: ${THRESHOLDS.gas_level})`);
  }
  if (data.pressure > THRESHOLDS.pressure) {
    reasons.push(`Pressure critical: ${data.pressure} bar (threshold: ${THRESHOLDS.pressure})`);
  }

  return { isAlert: reasons.length > 0, reasons };
}

/**
 * Log alert to Firebase and send email notification.
 */
export async function triggerAlert(data, reasons) {
  const now = Date.now();

  // Log to Firebase regardless
  try {
    const logsRef = ref(db, 'biogas_data/alert_logs');
    await push(logsRef, {
      timestamp: serverTimestamp(),
      gas_level: data.gas_level,
      pressure: data.pressure,
      reasons,
    });
  } catch (err) {
    console.error('Failed to log alert:', err);
  }

  // Rate-limit email alerts
  if (now - lastAlertTime < ALERT_COOLDOWN) return;
  lastAlertTime = now;

  try {
    await emailjs.send(
      EMAILJS_SERVICE,
      EMAILJS_TEMPLATE,
      {
        alert_type: 'BIOGAS EMERGENCY',
        gas_level: data.gas_level,
        pressure: data.pressure,
        temperature: data.slurry_temp_inside,
        reasons: reasons.join('\n'),
        timestamp: new Date(data.timestamp).toLocaleString(),
      },
      EMAILJS_PUBLIC_KEY
    );
    console.log('Alert email sent');
  } catch (err) {
    console.error('EmailJS send failed:', err);
  }
}
