#include <WiFi.h>
#include <WebServer.h>
#include <ArduinoJson.h>
#include <DHT.h>

// --- CONFIGURACIÓN WI-FI ---
const char* ssid = "TU_WIFI";
const char* password = "TU_CLAVE";

// --- DEFINICIÓN DE PINES (Basado en tu PCB) ---
#define DHTPIN 4          // Pin SDA del DHT22
#define DHTTYPE DHT22     // Modelo del sensor

#define RPWM_PIN 2        // IO2 conectado al BTS7960 (Calentar)
#define LPWM_PIN 3        // IO3 conectado al BTS7960 (Enfriar)
#define FAN_PIN 10        // IO10 conectado al SIG del MOSFET (Ventilador interno)

// --- PARÁMETROS DE CONTROL (Ahora modificables remotamente) ---
bool systemEnabled = true;
float tempObjetivo = 37.0;
float histeresis = 0.5;
int potenciaPWM = 180;
bool fanEnabled = true;

// --- VARIABLES DE ESTADO Y TELEMETRÍA ---
float tempActual = 0.0;
bool sensorOk = false;
String modoPeltier = "IDLE"; // "CALENTANDO", "ENFRIANDO", "IDLE"
int pwmActual = 0;

unsigned long ultimoTiempoLectura = 0;
const unsigned long INTERVALO_DHT = 2000; // 2 segundos entre lecturas

DHT dht(DHTPIN, DHTTYPE);
WebServer server(80);

// --- FUNCIONES DE CONTROL DEL HARDWARE ---
void calentar() {
  analogWrite(LPWM_PIN, 0);
  analogWrite(RPWM_PIN, potenciaPWM);
  modoPeltier = "CALENTANDO";
  pwmActual = potenciaPWM;
}

void enfriar() {
  analogWrite(RPWM_PIN, 0);
  analogWrite(LPWM_PIN, potenciaPWM);
  modoPeltier = "ENFRIANDO";
  pwmActual = potenciaPWM;
}

void apagarPeltier() {
  analogWrite(RPWM_PIN, 0);
  analogWrite(LPWM_PIN, 0);
  modoPeltier = "IDLE";
  pwmActual = 0;
}

// --- CABECERAS CORS (Permite conexión desde apps web/móviles) ---
void enviarCORS() {
  server.sendHeader("Access-Control-Allow-Origin", "*");
  server.sendHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  server.sendHeader("Access-Control-Allow-Headers", "Content-Type");
}

// --- ENDPOINT GET /status (Envía JSON de Telemetría) ---
void handleStatus() {
  enviarCORS();
  JsonDocument doc;

  // Device
  doc["device"]["id"] = "incubadora_esp32c3_01";
  doc["device"]["board"] = "ESP32-C3 SuperMini";
  doc["device"]["uptime_sec"] = millis() / 1000;
  doc["device"]["wifi_rssi"] = WiFi.RSSI();

  // Sensors
  doc["sensors"]["dht22"]["pin"] = DHTPIN;
  doc["sensors"]["dht22"]["temperature_c"] = sensorOk ? round(tempActual * 10.0) / 10.0 : 0.0;
  doc["sensors"]["dht22"]["sensor_ok"] = sensorOk;

  // Actuators
  doc["actuators"]["peltier_bts7960"]["rpwm_pin"] = RPWM_PIN;
  doc["actuators"]["peltier_bts7960"]["lpwm_pin"] = LPWM_PIN;
  doc["actuators"]["peltier_bts7960"]["mode"] = modoPeltier;
  doc["actuators"]["peltier_bts7960"]["current_pwm"] = pwmActual;

  doc["actuators"]["fan_mosfet"]["sig_pin"] = FAN_PIN;
  doc["actuators"]["fan_mosfet"]["is_on"] = (systemEnabled && fanEnabled);

  // Control
  doc["control"]["system_enabled"] = systemEnabled;
  doc["control"]["target_temp_c"] = tempObjetivo;
  doc["control"]["hysteresis_c"] = histeresis;
  doc["control"]["max_pwm"] = potenciaPWM;

  // Alerts
  doc["alerts"]["dht22_fault"] = !sensorOk;
  doc["alerts"]["emergency_cutoff"] = (!sensorOk || !systemEnabled);

  String respuesta;
  serializeJson(doc, respuesta);
  server.send(200, "application/json", respuesta);
}

// --- ENDPOINT POST /control (Recibe JSON de Comandos) ---
void handleControl() {
  enviarCORS();

  String body = server.body();
  if (body.length() == 0) {
    server.send(400, "application/json", "{\"error\":\"Cuerpo JSON vacío\"}");
    return;
  }

  JsonDocument doc;
  DeserializationError error = deserializeJson(doc, body);

  if (error) {
    server.send(400, "application/json", "{\"error\":\"JSON inválido\"}");
    return;
  }

  JsonObject params = doc["params"];
  if (!params.isNull()) {
    if (params.containsKey("system_enabled")) systemEnabled = params["system_enabled"].as<bool>();
    if (params.containsKey("target_temp_c")) tempObjetivo = params["target_temp_c"].as<float>();
    if (params.containsKey("hysteresis_c")) histeresis = params["hysteresis_c"].as<float>();
    if (params.containsKey("max_pwm")) potenciaPWM = constrain((int)params["max_pwm"].as<int>(), 0, 255);
    if (params.containsKey("fan_enabled")) fanEnabled = params["fan_enabled"].as<bool>();
  }

  // Aplicar cambio inmediato al ventilador y seguridad
  digitalWrite(FAN_PIN, (systemEnabled && fanEnabled) ? HIGH : LOW);
  if (!systemEnabled) {
    apagarPeltier();
  }

  Serial.println("Parámetros actualizados remotamente.");
  handleStatus(); // Devuelve el estado actualizado a la app
}

void setup() {
  Serial.begin(115200);

  // 1. Configurar pines del Puente H BTS7960
  pinMode(RPWM_PIN, OUTPUT);
  pinMode(LPWM_PIN, OUTPUT);
  apagarPeltier();

  // 2. Configurar pin del MOSFET para el ventilador interno
  pinMode(FAN_PIN, OUTPUT);
  digitalWrite(FAN_PIN, HIGH); // Inicia encendido

  // 3. Iniciar sensor DHT22
  dht.begin();
  Serial.println("Iniciando sistema de la incubadora...");

  // 4. Conectar a Wi-Fi
  WiFi.begin(ssid, password);
  Serial.print("Conectando a Wi-Fi");
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println("\nWi-Fi conectado!");
  Serial.print("IP de la incubadora: ");
  Serial.println(WiFi.localIP());

  // 5. Configurar rutas del servidor web
  server.on("/status", HTTP_GET, handleStatus);
  server.on("/control", HTTP_POST, handleControl);
  server.on("/control", HTTP_OPTIONS, []() {
    enviarCORS();
    server.send(204);
  });

  server.begin();
  Serial.println("Servidor API REST iniciado.");
}

void loop() {
  // Atender peticiones de la app en tiempo real
  server.handleClient();

  // Leer DHT22 y ejecutar control térmico cada 2 segundos sin bloquear
  unsigned long ahora = millis();
  if (ahora - ultimoTiempoLectura >= INTERVALO_DHT) {
    ultimoTiempoLectura = ahora;

    float temp = dht.readTemperature();

    if (isnan(temp)) {
      sensorOk = false;
      Serial.println("ALERTA: Falla de lectura en DHT22. Apagando potencia.");
      apagarPeltier();
      return;
    }

    sensorOk = true;
    tempActual = temp;

    Serial.print("Temp: ");
    Serial.print(tempActual);
    Serial.print(" °C | Objetivo: ");
    Serial.print(tempObjetivo);
    Serial.print(" °C | Estado: ");

    if (!systemEnabled) {
      apagarPeltier();
      Serial.println("SISTEMA APAGADO REMOTAMENTE");
      return;
    }

    // --- LÓGICA DE CONTROL TÉRMICO ---
    if (tempActual < (tempObjetivo - histeresis)) {
      calentar();
      Serial.println("CALENTANDO");
    }
    else if (tempActual > (tempObjetivo + histeresis)) {
      enfriar();
      Serial.println("ENFRIANDO");
    }
    else {
      apagarPeltier();
      Serial.println("ESTABLE");
    }
  }
}
