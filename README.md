# Incubadora

## 1. Estado y Versión

- **Versión presentada:** `v1.0-defensa` (Commit de referencia: `987f28d` — *actualizar con hash final tras guardar*).
- **Funcionalidades operativas:**
  - Adquisición de temperatura (°C) y humedad relativa (%) cada `2000 ms` mediante sensor digital **DHT22** (`GPIO 9`).
  - Control térmico en lazo cerrado por histéresis de 3 estados (`±0.5 °C` alrededor de `37.0 °C`) sobre una celda Peltier `TEC1-12706` mediante puente H **BTS7960** (`RPWM` en `GPIO 7` para calentamiento y `LPWM` en `GPIO 8` para enfriamiento).
  - Interfaz local integrada: pantalla **OLED I2C** (`GPIO 2` SDA / `GPIO 1` SCL) con temperatura medida, referencia, modo activo e IP, más **3 LEDs de estado** (`GPIO 4`, `GPIO 5`, `GPIO 6`) y lectura de **3 pulsadores** (`GPIO 10`, `GPIO 20`, `GPIO 21`).
  - Ventilación interna continua alimentada directamente desde `12 V` para convección constante sin conmutación por MOSFET.
  - Servidor web embebido en la ESP32-C3 (API REST HTTP con CORS) que entrega telemetría en JSON (`GET /status`) y recibe consignas (`POST /control`), conectado a la aplicación web en React.
  - Corte automático de potencia por seguridad (`apagarPeltier()`) ante falla de lectura del sensor (`NaN`) o desactivación remota (`system_enabled = false`), respaldado por fusible de `10 A` y termostato físico `KSD301`.
- **Modo de operación autónomo:** Toda la lógica de adquisición, control térmico, visualización local (OLED y LEDs) y corte por falla corre directamente en la **ESP32-C3 SuperMini**. El equipo mantiene la temperatura objetivo de forma autónoma sin necesidad de que la aplicación web externa esté abierta.
- **Cambios respecto a la Parte I / Trabajo futuro:** Se reemplazó el calefactor PTC on/off por celda Peltier con puente H PWM, el sensor TMP36 por DHT22 digital, y se eliminó el MOSFET del ventilador para asegurar flujo de aire continuo. Como trabajo futuro se plantea guardar las consignas en memoria no volátil (NVS) y habilitar la calibración local mediante los pulsadores físicos.

---

## 2. Arquitectura del Sistema y Estructura del Repositorio

### Diagrama de Bloques
<img width="863" height="365" alt="Captura de pantalla 2026-11-30 a la(s) 9 48 50 p  m" src="https://github.com/user-attachments/assets/61bf819f-3b22-4928-b76f-5ffff1e86895" />


### Flujo de Señales (Hardware ↔ Firmware)

| Módulo / Componente | Pin ESP32-C3 SuperMini | Tipo de Señal | Función |
| :--- | :---: | :---: | :--- |
| Sensor **DHT22** (`DATA`) | `GPIO 9` | Digital (1 hilo) | Entrada de temperatura (°C) y humedad (%) cada 2 s |
| Puente H **BTS7960** (`RPWM`) | `GPIO 7` | Salida PWM (0–255) | Activa calentamiento (`HEATING`) cuando `T < T_obj - hist` |
| Puente H **BTS7960** (`LPWM`) | `GPIO 8` | Salida PWM (0–255) | Activa enfriamiento (`COOLING`) cuando `T > T_obj + hist` |
| Pantalla **OLED SSD1306** | `GPIO 2` (SDA) / `GPIO 1` (SCL) | Bus I2C (`0x3C`) | Visualización local de temperatura, referencia, modo e IP |
| **LEDs de estado** (`LED1–LED3`) | `GPIO 5`, `GPIO 6`, `GPIO 4` | Salida Digital | Indicadores visuales de calentamiento, enfriamiento y sistema OK |
| **Pulsadores** (`BTN1–BTN3`) | `GPIO 10`, `GPIO 20`, `GPIO 21` | Entrada (`INPUT_PULLUP`) | Lectura de botones físicos reportada en telemetría `/status` |

### Enlaces a Archivos Principales
- **Electrónica (KiCad y archivos de fabricación):** [`electronica/kicad/`](electronica/kicad/) | [`electronica/outputs/`](electronica/outputs/)
- **Firmware (Código ESP32-C3):** [`firmware/`](firmware/)
- **Software (Aplicación web React):** [`software/`](software/)
- **Documentación, Datasheets y Bitácora:** [`docs/bitacora.md`](docs/bitacora.md) | [`docs/datasheets/`](docs/datasheets/) | [`docs/informes/`](docs/informes/)

---

## 3. Firmware (Compilación y Carga)

### Hardware y Herramientas
- **Placa:** ESP32-C3 SuperMini.
- **IDE:** Arduino IDE 2.x.
- **Paquete de placas (Boards Manager):** `esp32` by Espressif Systems (versión `3.0.7` o `3.3.10`).

### Librerías Requeridas (Gestor de Librerías)
1. **ArduinoJson** by Benoit Blanchon (`v7.x`).
2. **DHT sensor library** by Adafruit (junto con **Adafruit Unified Sensor**).
3. **Adafruit SSD1306** y **Adafruit GFX Library** (para la pantalla OLED I2C).
4. *Librerías integradas en el core ESP32:* `WiFi.h`, `WebServer.h` y `Wire.h`.

### Configuración en Arduino IDE (`Herramientas / Tools`)
- **Placa (Board):** `ESP32C3 Dev Module`
- **USB CDC On Boot:** `Enabled` *(obligatorio para visualizar el Monitor Serie)*
- **Partition Scheme:** `Default 4MB with spiffs (1.2MB APP/1.5MB SPIFFS)`

### Pasos para Compilar y Cargar
1. Abrir el archivo `.ino` dentro de [`firmware/`](firmware/).
2. Configurar las credenciales Wi-Fi (`ssid` y `password`) al inicio del archivo.
3. Conectar la **ESP32-C3 SuperMini** mediante USB-C de datos (si no entra en modo carga: mantener **BOOT**, pulsar **RST**, soltar **BOOT**).
4. Seleccionar el puerto serie y presionar **Subir (Upload)**. Al finalizar, pulsar **RST**.

---

## 4. Software (Aplicación Web en React)

La interfaz web se encuentra en [`software/`](software/) y se comunica con la ESP32-C3 mediante peticiones HTTP (`GET /status` y `POST /control`) dentro de la misma red Wi-Fi.

### Instalación y Ejecución
1. Tener instalado **Node.js** (`v18` o superior).
2. Abrir una terminal en la carpeta `software/`, instalar dependencias e iniciar el servidor local:
   ```bash
   cd software
   npm install
   npm run dev
