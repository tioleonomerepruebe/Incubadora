# Incubadora <img width="989" height="413" alt="Captura de pantalla 2026-11-30 a la(s) 5 23 53 p  m" src="https://github.com/user-attachments/assets/e7334e48-8d32-4917-8bf7-dbed8944fb3f" />


## 1. Estado y Versión

* **Versión presentada:** `v1.0-defensa` (Commit de referencia: `[PEGA_AQUI_TU_COMMIT]`).
* **Funcionalidades operativas:**
  * Adquisición de temperatura (°C) y humedad relativa (%) cada `2000 ms` mediante sensor digital **DHT22** (`GPIO 4`).
  * Control térmico en lazo cerrado por histéresis (`±0.5 °C` alrededor de `37.0 °C`) sobre una celda Peltier mediante puente H **BTS7960** (`RPWM` en `GPIO 2` para calentamiento y `LPWM` en `GPIO 3` para enfriamiento).
  * Ventilación interna continua alimentada directamente desde el bus de potencia para convección constante.
  * Servidor web embebido en la ESP32-C3 (API REST HTTP con CORS) que entrega telemetría en JSON (`GET /status`) y recibe consignas (`POST /control`), conectado a la aplicación web en React.
  * Corte automático de potencia por seguridad (`apagarPeltier()`) ante falla de lectura del sensor (`NaN`) o desactivación remota (`system_enabled = false`).
* **Modo de operación autónomo:** Toda la lógica de adquisición, control térmico y corte por falla corre directamente en la **ESP32-C3 SuperMini**. El equipo mantiene la temperatura objetivo de forma autónoma sin depender de que la aplicación web esté abierta; la interfaz React se utiliza para visualización y ajuste remoto de parámetros.
* **Cambios respecto a la Parte I / Trabajo futuro:** Se eliminó la conmutación por MOSFET para el ventilador con el fin de asegurar flujo de aire continuo y simplificar la etapa de potencia. Como trabajo futuro se plantea guardar las consignas en memoria no volátil (NVS) frente a cortes de energía.

---

## 2. Arquitectura del Sistema y Estructura del Repositorio

### Diagrama de Bloques
<img width="975" height="412" alt="Captura de pantalla 2026-11-30 a la(s) 5 24 09 p  m" src="https://github.com/user-attachments/assets/f65bf4b0-6edc-4f02-8322-d5267cac6ee4" />

### Flujo de Señales (Hardware ↔ Firmware)

| Módulo / Componente | Pin ESP32-C3 SuperMini | Tipo de Señal | Función |
| :--- | :---: | :---: | :--- |
| Sensor **DHT22** (`SDA`) | `GPIO 4` | Digital | Entrada de temperatura (°C) y humedad (%) cada 2 s |
| Puente H **BTS7960** (`RPWM`) | `GPIO 2` | Salida PWM (0–255) | Activa calentamiento (`HEATING`) cuando `T < T_obj - hist` |
| Puente H **BTS7960** (`LPWM`) | `GPIO 3` | Salida PWM (0–255) | Activa enfriamiento (`COOLING`) cuando `T > T_obj + hist` |

### Enlaces a Archivos Principales
* **Electrónica (KiCad y archivos de fabricación):** [`electronica/kicad/`](electronica/kicad/) | [`electronica/outputs/`](electronica/outputs/)
* **Firmware (Código ESP32-C3):** [`firmware/`](firmware/)
* **Software (Aplicación web React):** [`software/`](software/)
* **Documentación y Bitácora:** [`docs/bitacora.md`](docs/bitacora.md) | [`docs/informes/`](docs/informes/)

---

## 3. Firmware (Compilación y Carga)

### Hardware y Herramientas
* **Placa:** ESP32-C3 SuperMini.
* **IDE:** Arduino IDE 2.x.
* **Paquete de placas (Boards Manager):** `esp32` by Espressif Systems (versión recomendada `3.0.7` o `3.3.10`).

### Librerías Requeridas (Gestor de Librerías)
1. **ArduinoJson** by Benoit Blanchon (`v7.x`, probada en `v7.2.0` o superior).
2. **DHT sensor library** by Adafruit (incluyendo **Adafruit Unified Sensor**).
3. *Librerías integradas en el core ESP32:* `WiFi.h` y `WebServer.h`.

### Configuración en Arduino IDE (`Herramientas / Tools`)
* **Placa (Board):** `ESP32C3 Dev Module`
* **USB CDC On Boot:** `Enabled` *(obligatorio para ver mensajes en el Monitor Serie)*
* **Partition Scheme:** `Default 4MB with spiffs (1.2MB APP/1.5MB SPIFFS)`

### Pasos para Compilar y Cargar
1. Abrir el archivo `.ino` de la carpeta [`firmware/`](firmware/).
2. Configurar las credenciales de red Wi-Fi (`ssid` y `password`) al inicio del código.
3. Conectar la **ESP32-C3 SuperMini** al computador mediante un cable USB-C de datos.
4. Si no entra automáticamente en modo carga: mantener presionado **BOOT**, pulsar y soltar **RST**, y soltar **BOOT**.
5. Seleccionar el puerto serie (`/dev/cu.usbmodem...` o `COMx`) y presionar **Subir (Upload)**. Al terminar, pulsar **RST**.

---

## 4. Software (Aplicación Web en React)

La interfaz web de monitoreo y control se encuentra en [`software/`](software/) y se comunica con la ESP32-C3 mediante peticiones HTTP (`GET /status` y `POST /control`) dentro de la misma red Wi-Fi.

### Instalación y Ejecución
1. Tener instalado **Node.js** (`v18` o superior).
2. Abrir una terminal dentro de la carpeta `software/` e instalar dependencias:
   ```bash
   cd software
   npm install
