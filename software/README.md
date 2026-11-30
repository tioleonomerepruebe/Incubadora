# Incubadora ESP32-C3

Aplicación web de monitoreo y control remoto para una incubadora de laboratorio (ESP32-C3 SuperMini + DHT22 + Peltier BTS7960).

## Desarrollo

```bash
npm install
npm run dev
```

Por defecto arranca en **modo simulación**. Para hablar con la placa, desactivá la simulación e ingresá la IP local del ESP32-C3 (`GET /status`, `POST /control`).
