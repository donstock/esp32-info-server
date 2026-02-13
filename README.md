# 🌐 ESP32 Information Server

Servidor Node.js que recopila y sirve información (clima, noticias, bolsa, alertas) para pantallas ESP32.

## 🚀 DESPLIEGUE RÁPIDO EN RENDER (RECOMENDADO)

**Para desplegar en la nube GRATIS en 10 minutos:**

👉 **Lee la [GUÍA COMPLETA DE RENDER](GUIA_RENDER.md)**

**Resumen ultra rápido:**
1. Sube el código a GitHub
2. Conecta GitHub con Render
3. Configura 1 API key (NewsAPI)
4. ¡Listo! Tendrás una URL como `https://tu-app.onrender.com`

---

## 📋 Características

- ☁️ **Clima actual y pronóstico** para Aldaia, Valencia
- 📰 **Noticias** de España, Europa y Mundo (sin deportes)
- 📈 **Datos bursátiles**: IBEX35, EuroStoxx, S&P500, EUR/USD
- 🚨 **Sistema de alertas** de movimiento desde otros ESP32
- 🔄 **Actualización automática** cada 15 minutos
- 💾 **Caché en memoria** para respuestas rápidas

## 🚀 Instalación Rápida

### En tu VPS (Ubuntu/Debian)

```bash
# 1. Subir archivos al servidor
scp -r esp32-server/* user@tu-servidor.com:/home/user/esp32-server/

# 2. Conectar por SSH
ssh user@tu-servidor.com

# 3. Ir a la carpeta del proyecto
cd esp32-server

# 4. Ejecutar instalación automática
chmod +x install.sh
./install.sh

# 5. Configurar API keys
nano .env
# Pega tus claves API aquí

# 6. Iniciar servidor
npm start
```

## 🔑 APIs Necesarias

### 1. Open-Meteo (Clima)
- ✅ **COMPLETAMENTE GRATIS**
- ✅ **SIN REGISTRO** - No necesita API key
- ✅ **SIN LÍMITES** para uso normal
- Web: https://open-meteo.com/
- Datos: Clima actual, pronóstico, temperaturas, viento, humedad

### 2. NewsAPI (Noticias)
- Registro: https://newsapi.org/
- Plan: Developer (100 requests/día) - GRATIS
- Obtener: API Key

### 3. Yahoo Finance (Bolsa)
- ✅ **SIN API KEY NECESARIA**
- Usamos su API pública gratuita
- Datos: IBEX35, EuroStoxx, S&P500, EUR/USD

## ⚙️ Configuración (.env)

```env
PORT=3000
NEWSAPI_KEY=tu_clave_aqui  # Solo necesitas esta
CITY=Aldaia
LAT=39.4667
LON=-0.4667
UPDATE_INTERVAL=15
```

**Nota:** Solo necesitas la API key de NewsAPI. El clima usa Open-Meteo (sin API key) y la bolsa usa Yahoo Finance (sin API key).

## 📡 Endpoints Disponibles

### Obtener Datos

```
GET /api/data          - Todos los datos en un solo request
GET /api/weather       - Solo clima actual
GET /api/forecast      - Solo pronóstico
GET /api/news          - Solo noticias
GET /api/stocks        - Solo bolsa
GET /api/alerts        - Solo alertas de movimiento
GET /api/status        - Estado del servidor
```

### Enviar Alertas

```
POST /api/alert/motion
Content-Type: application/json

{
  "device_id": "ESP32_001",
  "location": "Garaje",
  "timestamp": "2024-02-13T10:30:00Z"
}
```

## 🎯 Respuesta de Ejemplo

```json
{
  "weather": {
    "location": "Aldaia, Valencia",
    "temperature": 18,
    "temp_min": 14,
    "temp_max": 21,
    "humidity": 65,
    "wind_speed": 12,
    "description": "Pocas nubes"
  },
  "forecast": {
    "date": "mañana",
    "temp_max": 22,
    "temp_min": 15,
    "wind_speed": 10,
    "description": "Despejado"
  },
  "news": {
    "spain": [...],
    "europe": [...],
    "world": [...]
  },
  "stocks": {
    "ibex35": {
      "price": "10523.45",
      "change": "+45.23",
      "changePercent": "+0.43"
    },
    ...
  },
  "alerts": [...]
}
```

## 🔧 Comandos Útiles

### Desarrollo
```bash
npm start              # Iniciar servidor
npm run dev            # Modo desarrollo con auto-reload
```

### Producción con PM2
```bash
pm2 start server.js --name esp32-server
pm2 logs esp32-server
pm2 restart esp32-server
pm2 stop esp32-server
pm2 delete esp32-server
```

### Iniciar automáticamente al reiniciar
```bash
pm2 startup
pm2 save
```

## 🌍 Abrir Puertos en Firewall

```bash
# Ubuntu/Debian con UFW
sudo ufw allow 3000/tcp
sudo ufw reload

# O configurar nginx como reverse proxy (recomendado)
```

## 🔐 Nginx Reverse Proxy (Recomendado)

```nginx
server {
    listen 80;
    server_name tu-dominio.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

## 📱 Código ESP32

Ver carpeta `/esp32-client` para código de ejemplo del ESP32 con pantalla TFT.

## 🐛 Solución de Problemas

### El servidor no inicia
```bash
# Verificar logs
pm2 logs esp32-server

# Verificar puerto ocupado
sudo lsof -i :3000
```

### No se obtienen datos
```bash
# Verificar API keys en .env
cat .env

# Probar manualmente
curl http://localhost:3000/api/status
```

### Actualización forzada
```bash
curl -X POST http://localhost:3000/api/refresh
```

## 📊 Monitoreo

```bash
# Ver estado
pm2 status

# Ver uso de recursos
pm2 monit

# Ver logs en tiempo real
pm2 logs esp32-server --lines 100
```

## 🎨 Personalización

- **Cambiar ubicación**: Edita `LAT`, `LON`, `CITY` en `.env`
- **Intervalo de actualización**: Modifica `UPDATE_INTERVAL` en `.env`
- **Límite de alertas**: Edita línea 82 en `server.js`
- **Número de noticias**: Edita línea 28 en `services/newsService.js`

## 📄 Licencia

MIT

## 🤝 Contribuir

Las pull requests son bienvenidas. Para cambios importantes, abre primero un issue.

## 📧 Soporte

¿Problemas? Abre un issue en GitHub o contacta al desarrollador.
