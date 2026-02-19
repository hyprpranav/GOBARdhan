# 🌿 GOBARdhan 2.0 — Intelligent Biogas Monitoring System

A modern, futuristic web application for real-time monitoring of a biogas digestion system. Built with **React**, **Three.js**, **Firebase Realtime Database**, and **EmailJS**. Paired with optimized **ESP32 WROOM** firmware.

---

## ✨ Features

- **3D Immersive Landing Page** — animated biogas dome, floating methane particles, vibrant agricultural theme
- **Real-time Dashboard** — 3D digestion ring, tank fill visualization, pressure gauge, temperature globe
- **Firebase Real-time Sync** — `onValue` listener, no polling, instant updates
- **Emergency Alerts** — red overlay + EmailJS email notification + Firebase alert logs
- **Mobile-first Design** — responsive, smooth, PWA-ready
- **ESP32 Firmware** — non-blocking, WiFi auto-reconnect, 5-min periodic + instant emergency sends
- **Vercel Deployable** — single command deploy
- **APK Convertible** — wrap with Capacitor/WebView for Android

---

## 📁 Project Structure

```
GOBARdhan2.0/
├── public/              # Static assets
├── src/
│   ├── components/      # UI components
│   │   ├── three/       # Three.js 3D components
│   │   │   ├── BiogasDome.jsx
│   │   │   ├── DigestionRing.jsx
│   │   │   ├── MethaneParticles.jsx
│   │   │   ├── PressureGauge.jsx
│   │   │   └── TemperatureGlobe.jsx
│   │   ├── TankFill.jsx
│   │   ├── AlertOverlay.jsx
│   │   ├── DataCard.jsx
│   │   └── Logo.jsx
│   ├── firebase/        # Firebase config & hooks
│   │   ├── config.js
│   │   ├── useBiogasData.js
│   │   └── alerts.js
│   ├── pages/           # Route pages
│   │   ├── Landing.jsx
│   │   └── Dashboard.jsx
│   ├── styles/          # CSS modules
│   │   ├── global.css
│   │   ├── landing.css
│   │   └── dashboard.css
│   ├── App.jsx
│   └── main.jsx
├── esp32/               # ESP32 firmware
│   └── gobardhan_firmware.ino
├── .env.example         # Environment template
├── vercel.json          # Vercel deployment config
├── vite.config.js       # Vite configuration
├── package.json
└── README.md
```

---

## 🚀 Quick Start

### 1. Clone & Install

```bash
git clone <your-repo-url>
cd GOBARdhan2.0
npm install
```

### 2. Configure Environment

```bash
cp .env.example .env
# Edit .env with your Firebase and EmailJS credentials
```

### 3. Firebase Setup

1. Create a Firebase project at [console.firebase.google.com](https://console.firebase.google.com)
2. Enable **Realtime Database**
3. Set database rules (for development):
   ```json
   {
     "rules": {
       ".read": true,
       ".write": true
     }
   }
   ```
4. Copy your web app config values into `.env`

### 4. EmailJS Setup

1. Create account at [emailjs.com](https://www.emailjs.com)
2. Create a service (Gmail/Outlook)
3. Create a template with variables: `{{alert_type}}`, `{{gas_level}}`, `{{pressure}}`, `{{temperature}}`, `{{reasons}}`, `{{timestamp}}`
4. Copy Service ID, Template ID, and Public Key into `.env`

### 5. Run Development Server

```bash
npm run dev
```

---

## 🔧 Firebase Data Structure

```
biogas_data/
├── latest/
│   ├── digestion_percentage: 45.2
│   ├── digestion_stage: "Acidogenesis"
│   ├── tank_fill_percent: 62.5
│   ├── slurry_temp_inside: 37.8
│   ├── outer_temp: 28.3
│   ├── gas_level: 420
│   ├── pressure: 1.02
│   └── timestamp: 1708444800000
└── alert_logs/
    └── <auto-id>/
        ├── timestamp: <server>
        ├── gas_level: 780
        ├── pressure: 1.65
        └── reasons: [...]
```

---

## 📟 ESP32 Firmware

### Hardware Required
- ESP32 WROOM module
- MQ-4 methane gas sensor (analog pin 34)
- BMP280 pressure/temp sensor (I2C)
- DS18B20 waterproof temp sensor (GPIO 4)
- DHT22 ambient temp sensor (GPIO 5)

### Arduino Libraries
- `ArduinoJson` (v7+)
- `Adafruit BMP280`
- `OneWire`
- `DallasTemperature`
- `DHT sensor library`

### Flash Firmware
1. Open `esp32/gobardhan_firmware.ino` in Arduino IDE
2. Edit WiFi and Firebase credentials at the top
3. Select board: **ESP32 Dev Module**
4. Upload

### Behavior
- Reads sensors every **10 seconds**
- Sends to Firebase every **5 minutes**
- Sends **immediately** on emergency (gas > 700 ppm or pressure > 1.5 bar)
- Auto-reconnects WiFi
- Non-blocking loop — no `delay()` in main loop

---

## ☁️ Deploy to Vercel

```bash
npm run build
npx vercel --prod
```

Or connect your GitHub repo to Vercel for auto-deploys.

---

## 📱 Convert to APK (Android)

Using **Capacitor**:

```bash
npm install @capacitor/core @capacitor/cli
npx cap init GOBARdhan com.gobardhan.app
npm run build
npx cap add android
npx cap copy android
npx cap open android
```

Then build the APK in Android Studio.

---

## ⚡ Performance Notes

- **No polling** — Firebase `onValue` listener for real-time push
- **No heavy state libraries** — plain React hooks with ref-based dedup
- **3D optimization** — instanced meshes, low-poly geometries, DPR capped at 1.5
- **Re-render control** — JSON diff prevents unnecessary state updates
- **Mobile smooth** — 60fps target, touch-optimized, minimal DOM layers

---

## 🛡️ Safety Thresholds

| Parameter  | Threshold | Action                          |
| ---------- | --------- | ------------------------------- |
| Gas Level  | > 700 ppm | Red alert + email + Firebase log |
| Pressure   | > 1.5 bar | Red alert + email + Firebase log |

---

## 📄 License

MIT — Built for clean energy innovation.
