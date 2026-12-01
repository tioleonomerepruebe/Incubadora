#include <WiFi.h>
#include <WebServer.h>
#include <ArduinoJson.h>
#include <DHT.h>
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>

// --- CONFIGURACIÓN WI-FI ---
const char* ssid = "TU_WIFI";
const char* password = "TU_CLAVE";

// --- DEFINICIÓN DE PINES (Según tu PCB) ---
#define DHTPIN 9            // IO9 -> DHT22
#define DHTTYPE DHT22       // Modelo del sensor

#define RPWM_PIN 7          // IO7 -> OUT (BTS7960 Calentar)
#define LPWM_PIN 8          // IO8 -> OUT (BTS7960 Enfriar)

#define LED1_PIN 5          // IO5 -> LED 1
#define LED2_PIN 6          // IO6 -> LED 2
#define LED3_PIN 4          // IO4 -> LED 3

#define BTN1_PIN 10         // IO10 -> BOTON 1 (activo en LOW con INPUT_PULLUP)
#define BTN2_PIN 20         // IO20 -> BOTON 2 (activo en LOW con INPUT_PULLUP)
#define BTN3_PIN 21         // IO21 -> BOTON 3 (activo en LOW con INPUT_PULLUP)

#define OLED_SDA 2          // IO2 -> OLED SDA
#define OLED_SCL 1          // IO1 -> OLED SCL
#define SCREEN_WIDTH 128
#define SCREEN_HEIGHT 64
#define OLED_ADDR 0x3C

// IO3 -> No va a nada
// IO0 -> Libre
// Ventiladores conectados directo a alimentación constante (sin módulo MOSFET ni pin GPIO)

// --- PARÁMETROS DE CONTROL ---
bool systemEnabled = true;
float tempObjetivo = 37.0;
float histeresis = 0.5;
int potenciaPWM = 180;
bool fanConstantOn = true; // Ventiladores encendidos constantemente por conexión directa

// --- VARIABLES DE ESTADO Y TELEMETRÍA ---
float tempActual = 0.0;
float humActual = 0.0;
bool sensorOk = false;
bool oledOk = false;
String modoPeltier = "IDLE"; // "HEATING", "COOLING", "IDLE"
int pwmActual = 0;

unsigned long ultimoTiempoLectura = 0;
const unsigned long INTERVALO_DHT = 2000; // 2 segundos entre lecturas

DHT dht(DHTPIN, DHTTYPE);
Adafruit_SSD1306 display(SCREEN_WIDTH, SCREEN_HEIGHT, &Wire, -1);
WebServer server(80);

// --- FUNCIONES DE CONTROL DEL HARDWARE ---
void actualizarIndicadoresLED() {
  // LED3 (IO4) indica que el sistema está habilitado y el sensor responde
  digitalWrite(LED3_PIN, (systemEnabled && sensorOk) ? HIGH : LOW);

  if (!systemEnabled || !sensorOk) {
    digitalWrite(LED1_PIN, LOW);
    digitalWrite(LED2_PIN, LOW);
    return;
  }

  if (modoPeltier == "HEATING") {
    digitalWrite(LED1_PIN, HIGH);
    digitalWrite(LED2_PIN, LOW);
  } else if (modoPeltier == "COOLING") {
    digitalWrite(LED1_PIN, LOW);
    digitalWrite(LED2_PIN, HIGH);
  } else {
    digitalWrite(LED1_PIN, LOW);
    digitalWrite(LED2_PIN, LOW);
  }
}

void actualizarOLED() {
  if (!oledOk) return;

  display.clearDisplay();
  display.setCursor(0, 0);

  display.print("Temp: ");
  if (sensorOk) {
    display.print(tempActual, 1);
    display.println(" C");
  } else {
    display.println("ERR");
  }

  display.print("Obj:  ");
  display.print(tempObjetivo, 1);
  display.println(" C");

  display.print("Modo: ");
  display.println(systemEnabled ? modoPeltier : "OFF");

  if (WiFi.status() == WL_CONNECTED) {
    display.print("IP: ");
    display.println(WiFi.localIP());
  } else {
    display.println("WiFi: --");
  }

  display.display();
}

void calentar() {
  analogWrite(LPWM_PIN, 0);
  analogWrite(RPWM_PIN, potenciaPWM);
  modoPeltier = "HEATING";
  pwmActual = potenciaPWM;
  actualizarIndicadoresLED();
}

void enfriar() {
  analogWrite(RPWM_PIN, 0);
  analogWrite(LPWM_PIN, potenciaPWM);
  modoPeltier = "COOLING";
  pwmActual = potenciaPWM;
  actualizarIndicadoresLED();
}

void apagarPeltier() {
  analogWrite(RPWM_PIN, 0);
  analogWrite(LPWM_PIN, 0);
  modoPeltier = "IDLE";
  pwmActual = 0;
  actualizarIndicadoresLED();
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

  // Sensors & Inputs
  doc["sensors"]["dht22"]["pin"] = DHTPIN;
  doc["sensors"]["dht22"]["temperature_c"] = sensorOk ? round(tempActual * 10.0) / 10.0 : 0.0;
  doc["sensors"]["dht22"]["humidity_pct"] = sensorOk ? round(humActual * 10.0) / 10.0 : 0.0;
  doc["sensors"]["dht22"]["sensor_ok"] = sensorOk;

  doc["sensors"]["oled"]["sda_pin"] = OLED_SDA;
  doc["sensors"]["oled"]["scl_pin"] = OLED_SCL;
  doc["sensors"]["oled"]["oled_ok"] = oledOk;

  doc["inputs"]["buttons"]["btn1_io10_pressed"] = (digitalRead(BTN1_PIN) == LOW);
  doc["inputs"]["buttons"]["btn2_io20_pressed"] = (digitalRead(BTN2_PIN) == LOW);
  doc["inputs"]["buttons"]["btn3_io21_pressed"] = (digitalRead(BTN3_PIN) == LOW);

  // Actuators
  doc["actuators"]["peltier_bts7960"]["rpwm_pin"] = RPWM_PIN;
  doc["actuators"]["peltier_bts7960"]["lpwm_pin"] = LPWM_PIN;
  doc["actuators"]["peltier_bts7960"]["mode"] = modoPeltier;
  doc["actuators"]["peltier_bts7960"]["current_pwm"] = pwmActual;

  doc["actuators"]["leds"]["led1_io5"] = digitalRead(LED1_PIN) == HIGH;
  doc["actuators"]["leds"]["led2_io6"] = digitalRead(LED2_PIN) == HIGH;
  doc["actuators"]["leds"]["led3_io4"] = digitalRead(LED3_PIN) == HIGH;

  doc["actuators"]["fan"]["direct_power"] = true;
  doc["actuators"]["fan"]["is_on"] = fanConstantOn;

  // Control
  doc["control"]["system_enabled"] = systemEnabled;
  doc["control"]["target_temp_c"] = tempObjetivo;
  doc["control"]["hysteresis_c"] = histeresis;
  doc["control"]["max_pwm"] = potenciaPWM;
  doc["control"]["fan_enabled"] = fanConstantOn;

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

  if (!server.hasArg("plain")) {
    server.send(400, "application/json", "{\"error\":\"Cuerpo JSON vacío\"}");
    return;
  }

  JsonDocument doc;
  DeserializationError error = deserializeJson(doc, server.arg("plain"));

  if (error) {
    server.send(400, "application/json", "{\"error\":\"JSON inválido\"}");
    return;
  }

  JsonObject params = doc["params"];
  if (!params.isNull()) {
    if (params["system_enabled"].is<bool>()) systemEnabled = params["system_enabled"];
    if (params["target_temp_c"].is<float>()) tempObjetivo = params["target_temp_c"];
    if (params["hysteresis_c"].is<float>())  histeresis = params["hysteresis_c"];
    if (params["max_pwm"].is<int>())         potenciaPWM = constrain((int)params["max_pwm"], 0, 255);
    // fan_enabled ya no apaga los ventiladores porque van conectados directo a energía
  }

  if (!systemEnabled) {
    apagarPeltier();
  } else {
    actualizarIndicadoresLED();
  }

  actualizarOLED();
  Serial.println("Parámetros actualizados remotamente.");
  handleStatus(); // Devuelve el estado actualizado a la app
}

void setup() {
  Serial.begin(115200);

  // 1. Configurar pines de salida (BTS7960 y LEDs)
  pinMode(RPWM_PIN, OUTPUT);
  pinMode(LPWM_PIN, OUTPUT);
  pinMode(LED1_PIN, OUTPUT);
  pinMode(LED2_PIN, OUTPUT);
  pinMode(LED3_PIN, OUTPUT);
  apagarPeltier();

  // 2. Configurar pines de botones (con pull-up interno hacia GND)
  pinMode(BTN1_PIN, INPUT_PULLUP);
  pinMode(BTN2_PIN, INPUT_PULLUP);
  pinMode(BTN3_PIN, INPUT_PULLUP);

  // 3. Iniciar bus I2C y pantalla OLED (SDA=IO2, SCL=IO1)
  Wire.begin(OLED_SDA, OLED_SCL);
  if (display.begin(SSD1306_SWITCHCAPVCC, OLED_ADDR)) {
    oledOk = true;
    display.clearDisplay();
    display.setTextSize(1);
    display.setTextColor(SSD1306_WHITE);
    display.setCursor(0, 0);
    display.println("Incubadora iniciando");
    display.display();
  } else {
    oledOk = false;
    Serial.println("Advertencia: OLED no detectada en 0x3C (SDA=IO2, SCL=IO1).");
  }

  // 4. Iniciar sensor DHT22 en IO9
  dht.begin();
  Serial.println("Iniciando sistema de la incubadora...");

  // 5. Conectar a Wi-Fi
  WiFi.begin(ssid, password);
  Serial.print("Conectando a Wi-Fi");
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println("\nWi-Fi conectado!");
  Serial.print("IP de la incubadora: ");
  Serial.println(WiFi.localIP());
  actualizarOLED();

  // 6. Configurar rutas del servidor web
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
    float hum = dht.readHumidity();

    if (isnan(temp) || isnan(hum)) {
      sensorOk = false;
      Serial.println("ALERTA: Falla de lectura en DHT22. Apagando potencia.");
      apagarPeltier();
      actualizarOLED();
      return;
    }

    sensorOk = true;
    tempActual = temp;
    humActual = hum;

    Serial.print("Temp: ");
    Serial.print(tempActual);
    Serial.print(" °C | Objetivo: ");
    Serial.print(tempObjetivo);
    Serial.print(" °C | Estado: ");

    if (!systemEnabled) {
      apagarPeltier();
      Serial.println("SISTEMA APAGADO REMOTAMENTE");
      actualizarOLED();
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

    actualizarOLED();
  }
}
