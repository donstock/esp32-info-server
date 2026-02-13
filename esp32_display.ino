/*
 * ESP32 Information Display Client
 * Pantalla TFT LCD a color
 * Conecta al servidor Node.js para obtener información
 * 
 * Librerías necesarias:
 * - TFT_eSPI (https://github.com/Bodmer/TFT_eSPI)
 * - ArduinoJson (https://arduinojson.org/)
 * - WiFi (incluida por defecto en ESP32)
 */

#include <WiFi.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>
#include <TFT_eSPI.h>

// ============ CONFIGURACIÓN WIFI ============
const char* ssid = "TU_WIFI_SSID";
const char* password = "TU_WIFI_PASSWORD";

// ============ CONFIGURACIÓN SERVIDOR ============
const char* serverUrl = "http://TU_IP_SERVIDOR:3000/api/data";

// ============ CONFIGURACIÓN PANTALLA ============
TFT_eSPI tft = TFT_eSPI();

// ============ VARIABLES GLOBALES ============
unsigned long lastUpdate = 0;
const unsigned long updateInterval = 60000; // Actualizar cada 60 segundos

// Estructuras para almacenar datos
struct WeatherData {
  int temperature;
  int temp_min;
  int temp_max;
  int humidity;
  int wind_speed;
  String description;
};

struct ForecastData {
  String date;
  int temp_max;
  int temp_min;
  String description;
};

struct StockData {
  float ibex_price;
  float ibex_change;
  float sp500_price;
  float sp500_change;
  float eur_usd;
};

WeatherData currentWeather;
ForecastData forecast;
StockData stocks;
int alertCount = 0;

// ============ FUNCIONES DE PANTALLA ============

void initDisplay() {
  tft.init();
  tft.setRotation(1); // Horizontal (ajustar según tu pantalla)
  tft.fillScreen(TFT_BLACK);
  tft.setTextColor(TFT_WHITE, TFT_BLACK);
  tft.setTextSize(2);
}

void showLoadingScreen() {
  tft.fillScreen(TFT_BLACK);
  tft.setTextColor(TFT_CYAN);
  tft.setTextSize(3);
  tft.setCursor(40, 60);
  tft.println("Conectando...");
  tft.setTextSize(2);
  tft.setTextColor(TFT_WHITE);
  tft.setCursor(30, 100);
  tft.print("WiFi: ");
  tft.println(ssid);
}

void showConnectionError() {
  tft.fillScreen(TFT_RED);
  tft.setTextColor(TFT_WHITE);
  tft.setTextSize(2);
  tft.setCursor(20, 60);
  tft.println("Error de Conexion");
  tft.setCursor(20, 90);
  tft.println("Reintentando...");
}

void drawWeatherSection(int y) {
  // Título y ubicación
  tft.setTextColor(TFT_YELLOW, TFT_BLACK);
  tft.setTextSize(2);
  tft.setCursor(5, y);
  tft.print("ALDAIA");
  
  // Temperatura grande
  tft.setTextColor(TFT_WHITE, TFT_BLACK);
  tft.setTextSize(5);
  tft.setCursor(140, y - 8);
  tft.print(currentWeather.temperature);
  tft.setTextSize(3);
  tft.print("C");
  
  // Descripción
  tft.setTextSize(1);
  tft.setTextColor(TFT_CYAN, TFT_BLACK);
  tft.setCursor(5, y + 25);
  tft.print(currentWeather.description);
  
  // Min/Max
  tft.setTextColor(TFT_LIGHTGREY, TFT_BLACK);
  tft.setCursor(5, y + 40);
  tft.print("Min:");
  tft.setTextColor(TFT_CYAN, TFT_BLACK);
  tft.print(currentWeather.temp_min);
  tft.setTextColor(TFT_LIGHTGREY, TFT_BLACK);
  tft.print("C  Max:");
  tft.setTextColor(TFT_RED, TFT_BLACK);
  tft.print(currentWeather.temp_max);
  tft.print("C");
  
  // Humedad y viento
  tft.setTextColor(TFT_WHITE, TFT_BLACK);
  tft.setCursor(5, y + 55);
  tft.print("Humedad:");
  tft.print(currentWeather.humidity);
  tft.print("%  Viento:");
  tft.print(currentWeather.wind_speed);
  tft.print("km/h");
}

void drawForecastSection(int y) {
  tft.setTextColor(TFT_YELLOW, TFT_BLACK);
  tft.setTextSize(1);
  tft.setCursor(5, y);
  tft.print("MANANA: ");
  tft.setTextColor(TFT_CYAN, TFT_BLACK);
  tft.print(forecast.description);
  
  tft.setTextColor(TFT_WHITE, TFT_BLACK);
  tft.setCursor(5, y + 12);
  tft.print("Max:");
  tft.setTextColor(TFT_RED, TFT_BLACK);
  tft.print(forecast.temp_max);
  tft.setTextColor(TFT_WHITE, TFT_BLACK);
  tft.print("C  Min:");
  tft.setTextColor(TFT_CYAN, TFT_BLACK);
  tft.print(forecast.temp_min);
  tft.print("C");
}

void drawStocksSection(int y) {
  tft.setTextColor(TFT_YELLOW, TFT_BLACK);
  tft.setTextSize(1);
  tft.setCursor(5, y);
  tft.print("MERCADOS");
  
  // IBEX35
  tft.setTextColor(TFT_WHITE, TFT_BLACK);
  tft.setCursor(5, y + 12);
  tft.print("IBEX: ");
  tft.print(stocks.ibex_price, 0);
  
  tft.setTextColor(stocks.ibex_change >= 0 ? TFT_GREEN : TFT_RED, TFT_BLACK);
  tft.print(" ");
  if (stocks.ibex_change >= 0) tft.print("+");
  tft.print(stocks.ibex_change, 1);
  
  // S&P500
  tft.setTextColor(TFT_WHITE, TFT_BLACK);
  tft.setCursor(5, y + 24);
  tft.print("S&P500: ");
  tft.print(stocks.sp500_price, 0);
  
  tft.setTextColor(stocks.sp500_change >= 0 ? TFT_GREEN : TFT_RED, TFT_BLACK);
  tft.print(" ");
  if (stocks.sp500_change >= 0) tft.print("+");
  tft.print(stocks.sp500_change, 1);
  
  // EUR/USD
  tft.setTextColor(TFT_WHITE, TFT_BLACK);
  tft.setCursor(5, y + 36);
  tft.print("EUR/USD: ");
  tft.print(stocks.eur_usd, 4);
}

void drawAlertsSection(int y) {
  if (alertCount > 0) {
    tft.fillRect(0, y, 320, 18, TFT_RED);
    tft.setTextColor(TFT_WHITE, TFT_RED);
    tft.setTextSize(2);
    tft.setCursor(10, y + 1);
    tft.print("! ALERTA MOV: ");
    tft.print(alertCount);
  }
}

void displayAllData() {
  tft.fillScreen(TFT_BLACK);
  
  // Clima actual (superior)
  drawWeatherSection(5);
  
  // Línea separadora
  tft.drawLine(0, 80, 320, 80, TFT_DARKGREY);
  
  // Pronóstico
  drawForecastSection(85);
  
  // Línea separadora
  tft.drawLine(0, 110, 320, 110, TFT_DARKGREY);
  
  // Mercados
  drawStocksSection(115);
  
  // Línea separadora (si hay alertas)
  if (alertCount > 0) {
    tft.drawLine(0, 168, 320, 168, TFT_DARKGREY);
  }
  
  // Alertas (parte inferior, si existen)
  if (alertCount > 0) {
    drawAlertsSection(220);
  }
  
  // Timestamp
  tft.setTextColor(TFT_DARKGREY, TFT_BLACK);
  tft.setTextSize(1);
  tft.setCursor(200, 230);
  tft.print(millis() / 1000);
  tft.print("s");
}

// ============ FUNCIONES DE RED ============

bool connectWiFi() {
  Serial.print("Conectando a WiFi");
  WiFi.begin(ssid, password);
  
  int attempts = 0;
  while (WiFi.status() != WL_CONNECTED && attempts < 30) {
    delay(500);
    Serial.print(".");
    attempts++;
  }
  
  if (WiFi.status() == WL_CONNECTED) {
    Serial.println("");
    Serial.println("WiFi conectado!");
    Serial.print("IP: ");
    Serial.println(WiFi.localIP());
    return true;
  }
  
  Serial.println("");
  Serial.println("Error: No se pudo conectar a WiFi");
  return false;
}

bool fetchData() {
  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("WiFi desconectado. Reconectando...");
    if (!connectWiFi()) {
      return false;
    }
  }
  
  HTTPClient http;
  http.begin(serverUrl);
  http.setTimeout(10000); // 10 segundos timeout
  
  Serial.println("Consultando servidor...");
  int httpCode = http.GET();
  
  if (httpCode == HTTP_CODE_OK) {
    String payload = http.getString();
    
    // Parsear JSON
    DynamicJsonDocument doc(8192); // 8KB buffer
    DeserializationError error = deserializeJson(doc, payload);
    
    if (error) {
      Serial.print("Error parseando JSON: ");
      Serial.println(error.c_str());
      http.end();
      return false;
    }
    
    // Extraer datos del clima
    JsonObject weather = doc["weather"];
    currentWeather.temperature = weather["temperature"] | 0;
    currentWeather.temp_min = weather["temp_min"] | 0;
    currentWeather.temp_max = weather["temp_max"] | 0;
    currentWeather.humidity = weather["humidity"] | 0;
    currentWeather.wind_speed = weather["wind_speed"] | 0;
    currentWeather.description = weather["description"].as<String>();
    
    // Extraer pronóstico
    JsonObject forecastObj = doc["forecast"];
    forecast.date = "Manana";
    forecast.temp_max = forecastObj["temp_max"] | 0;
    forecast.temp_min = forecastObj["temp_min"] | 0;
    forecast.description = forecastObj["description"].as<String>();
    
    // Extraer bolsa
    JsonObject stocksObj = doc["stocks"];
    
    JsonObject ibex = stocksObj["ibex35"];
    stocks.ibex_price = ibex["price"].as<String>().toFloat();
    stocks.ibex_change = ibex["change"].as<String>().toFloat();
    
    JsonObject sp500 = stocksObj["sp500"];
    stocks.sp500_price = sp500["price"].as<String>().toFloat();
    stocks.sp500_change = sp500["change"].as<String>().toFloat();
    
    JsonObject eurUsd = stocksObj["eur_usd"];
    stocks.eur_usd = eurUsd["rate"].as<String>().toFloat();
    
    // Contar alertas
    JsonArray alerts = doc["alerts"];
    alertCount = alerts.size();
    
    http.end();
    Serial.println("✓ Datos actualizados correctamente");
    return true;
    
  } else {
    Serial.print("Error HTTP: ");
    Serial.println(httpCode);
    if (httpCode > 0) {
      Serial.println(http.getString());
    }
    http.end();
    return false;
  }
}

// ============ SETUP ============

void setup() {
  Serial.begin(115200);
  delay(100);
  Serial.println("\n\n=== ESP32 Display - Iniciando ===");
  
  // Inicializar pantalla
  Serial.println("Inicializando pantalla...");
  initDisplay();
  showLoadingScreen();
  
  // Conectar WiFi
  Serial.println("Conectando WiFi...");
  if (!connectWiFi()) {
    showConnectionError();
    delay(5000);
    ESP.restart();
  }
  
  // Primera carga de datos
  Serial.println("Cargando datos iniciales...");
  if (fetchData()) {
    displayAllData();
    Serial.println("Sistema listo!");
  } else {
    showConnectionError();
    Serial.println("Error en carga inicial");
  }
  
  lastUpdate = millis();
}

// ============ LOOP ============

void loop() {
  unsigned long currentMillis = millis();
  
  // Actualizar datos cada 60 segundos
  if (currentMillis - lastUpdate >= updateInterval) {
    Serial.println("\n--- Ciclo de actualización ---");
    
    if (fetchData()) {
      displayAllData();
    } else {
      // Si falla, mostrar error temporal pero mantener datos antiguos
      tft.fillRect(0, 0, 320, 25, TFT_RED);
      tft.setTextColor(TFT_WHITE, TFT_RED);
      tft.setTextSize(2);
      tft.setCursor(10, 5);
      tft.print("Error conexion");
      
      delay(3000);
      displayAllData(); // Restaurar pantalla
    }
    
    lastUpdate = currentMillis;
  }
  
  delay(1000); // Pequeña pausa para no saturar el CPU
}
