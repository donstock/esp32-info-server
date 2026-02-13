require('dotenv').config();
const express = require('express');
const cors = require('cors');
const cron = require('node-cron');
const weatherService = require('./services/weatherService');
const newsService = require('./services/newsService');
const stocksService = require('./services/stocksService');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Almacenamiento en memoria de datos y alertas
let cachedData = {
  weather: null,
  forecast: null,
  news: null,
  stocks: null,
  lastUpdate: null
};

let motionAlerts = [];

// ============ FUNCIONES DE ACTUALIZACIÓN ============

async function updateAllData() {
  console.log('🔄 Actualizando datos...');
  try {
    const [weather, todayMinMax, forecast, news, stocks] = await Promise.all([
      weatherService.getCurrentWeather(),
      weatherService.getTodayMinMax(),
      weatherService.getForecast(),
      newsService.getNews(),
      stocksService.getStocks()
    ]);

    // Combinar datos del clima actual con min/max del día
    weather.temp_min = todayMinMax.temp_min;
    weather.temp_max = todayMinMax.temp_max;

    cachedData = {
      weather,
      forecast,
      news,
      stocks,
      lastUpdate: new Date().toISOString()
    };

    console.log('✅ Datos actualizados correctamente');
  } catch (error) {
    console.error('❌ Error actualizando datos:', error.message);
  }
}

// ============ ENDPOINTS ============

// Endpoint principal - Devuelve todos los datos
app.get('/api/data', (req, res) => {
  if (!cachedData.weather) {
    return res.status(503).json({ 
      error: 'Datos aún no disponibles. Espera unos segundos.' 
    });
  }

  res.json({
    ...cachedData,
    alerts: motionAlerts
  });
});

// Endpoint solo para clima actual
app.get('/api/weather', (req, res) => {
  if (!cachedData.weather) {
    return res.status(503).json({ error: 'Datos no disponibles' });
  }
  res.json(cachedData.weather);
});

// Endpoint solo para pronóstico
app.get('/api/forecast', (req, res) => {
  if (!cachedData.forecast) {
    return res.status(503).json({ error: 'Datos no disponibles' });
  }
  res.json(cachedData.forecast);
});

// Endpoint solo para noticias
app.get('/api/news', (req, res) => {
  if (!cachedData.news) {
    return res.status(503).json({ error: 'Datos no disponibles' });
  }
  res.json(cachedData.news);
});

// Endpoint solo para bolsa
app.get('/api/stocks', (req, res) => {
  if (!cachedData.stocks) {
    return res.status(503).json({ error: 'Datos no disponibles' });
  }
  res.json(cachedData.stocks);
});

// Endpoint para recibir alertas de movimiento desde otros ESP32
app.post('/api/alert/motion', (req, res) => {
  const { device_id, location, timestamp } = req.body;

  if (!device_id) {
    return res.status(400).json({ error: 'device_id es requerido' });
  }

  const alert = {
    device_id,
    location: location || 'Desconocida',
    timestamp: timestamp || new Date().toISOString(),
    id: Date.now()
  };

  motionAlerts.unshift(alert);
  
  // Mantener solo las últimas 10 alertas
  if (motionAlerts.length > 10) {
    motionAlerts = motionAlerts.slice(0, 10);
  }

  console.log(`🚨 Nueva alerta de movimiento: ${device_id} - ${alert.location}`);
  
  res.json({ 
    success: true, 
    message: 'Alerta recibida',
    alert 
  });
});

// Endpoint para obtener solo las alertas
app.get('/api/alerts', (req, res) => {
  res.json({ alerts: motionAlerts });
});

// Endpoint para limpiar alertas
app.delete('/api/alerts', (req, res) => {
  motionAlerts = [];
  res.json({ success: true, message: 'Alertas limpiadas' });
});

// Endpoint de estado del servidor
app.get('/api/status', (req, res) => {
  res.json({
    status: 'online',
    lastUpdate: cachedData.lastUpdate,
    dataAvailable: {
      weather: !!cachedData.weather,
      forecast: !!cachedData.forecast,
      news: !!cachedData.news,
      stocks: !!cachedData.stocks
    },
    alertCount: motionAlerts.length,
    uptime: process.uptime()
  });
});

// Endpoint para forzar actualización manual
app.post('/api/refresh', async (req, res) => {
  await updateAllData();
  res.json({ 
    success: true, 
    message: 'Datos actualizados',
    lastUpdate: cachedData.lastUpdate 
  });
});

// Ruta raíz - Página de bienvenida
app.get('/', (req, res) => {
  res.send(`
    <html>
      <head>
        <title>ESP32 Info Server</title>
        <style>
          body { font-family: Arial; max-width: 800px; margin: 50px auto; padding: 20px; }
          h1 { color: #333; }
          .endpoint { background: #f4f4f4; padding: 10px; margin: 10px 0; border-radius: 5px; }
          .status { color: green; font-weight: bold; }
        </style>
      </head>
      <body>
        <h1>🌐 ESP32 Information Server</h1>
        <p class="status">✅ Servidor funcionando correctamente</p>
        
        <h2>📡 Endpoints Disponibles:</h2>
        <div class="endpoint"><strong>GET</strong> /api/data - Todos los datos</div>
        <div class="endpoint"><strong>GET</strong> /api/weather - Clima actual</div>
        <div class="endpoint"><strong>GET</strong> /api/forecast - Pronóstico</div>
        <div class="endpoint"><strong>GET</strong> /api/news - Noticias</div>
        <div class="endpoint"><strong>GET</strong> /api/stocks - Bolsa</div>
        <div class="endpoint"><strong>GET</strong> /api/alerts - Alertas de movimiento</div>
        <div class="endpoint"><strong>POST</strong> /api/alert/motion - Enviar alerta</div>
        <div class="endpoint"><strong>GET</strong> /api/status - Estado del servidor</div>
        <div class="endpoint"><strong>POST</strong> /api/refresh - Forzar actualización</div>
        
        <h2>📊 Última actualización:</h2>
        <p>${cachedData.lastUpdate || 'Aún no hay datos'}</p>
      </body>
    </html>
  `);
});

// ============ PROGRAMACIÓN DE TAREAS ============

// Actualizar datos cada 15 minutos (personalizable en .env)
const updateInterval = process.env.UPDATE_INTERVAL || 15;
cron.schedule(`*/${updateInterval} * * * *`, () => {
  console.log(`⏰ Actualización programada (cada ${updateInterval} min)`);
  updateAllData();
});

// Limpiar alertas antiguas cada hora
cron.schedule('0 * * * *', () => {
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
  const initialCount = motionAlerts.length;
  
  motionAlerts = motionAlerts.filter(alert => 
    new Date(alert.timestamp) > oneHourAgo
  );
  
  if (motionAlerts.length < initialCount) {
    console.log(`🧹 Limpiadas ${initialCount - motionAlerts.length} alertas antiguas`);
  }
});

// ============ INICIO DEL SERVIDOR ============

app.listen(PORT, async () => {
  console.log(`
╔════════════════════════════════════════╗
║   🚀 ESP32 Info Server Iniciado       ║
║   📡 Puerto: ${PORT}                      ║
║   🌐 http://localhost:${PORT}            ║
╚════════════════════════════════════════╝
  `);
  
  // Actualizar datos al iniciar
  console.log('Cargando datos iniciales...');
  await updateAllData();
  console.log('✅ Servidor listo para recibir peticiones');
});

// Manejo de errores no capturados
process.on('unhandledRejection', (error) => {
  console.error('❌ Error no manejado:', error);
});
