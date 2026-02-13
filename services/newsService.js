const axios = require('axios');

const API_KEY = process.env.NEWSAPI_KEY;
const BASE_URL = 'https://newsapi.org/v2';

async function getNews() {
  try {
    // Obtener noticias de España, Europa y Mundo
    const [spainNews, europeNews, worldNews] = await Promise.all([
      getNewsByCategory('es', 'España'),
      getNewsByCategory('europe', 'Europa'),
      getNewsByCategory('world', 'Mundo')
    ]);

    return {
      spain: spainNews,
      europe: europeNews,
      world: worldNews,
      timestamp: new Date().toISOString()
    };
  } catch (error) {
    console.error('Error obteniendo noticias:', error.message);
    throw new Error('No se pudieron obtener las noticias');
  }
}

async function getNewsByCategory(region, categoryName) {
  try {
    let params = {
      apiKey: API_KEY,
      pageSize: 5,
      language: 'es',
      excludeDomains: 'marca.com,sport.es,as.com,mundodeportivo.com,espn.com' // Excluir deportes
    };

    // Configurar búsqueda según región
    if (region === 'es') {
      params.country = 'es';
      params.category = 'general';
    } else if (region === 'europe') {
      params.q = 'Europa OR European Union OR UE';
      params.sortBy = 'publishedAt';
    } else if (region === 'world') {
      params.q = 'internacional OR mundial';
      params.sortBy = 'publishedAt';
    }

    const response = await axios.get(`${BASE_URL}/top-headlines`, { params });

    // Filtrar deportes en los títulos también
    const sportsKeywords = ['fútbol', 'baloncesto', 'tenis', 'gol', 'partido', 'liga', 'champions'];
    
    const filteredArticles = response.data.articles
      .filter(article => {
        const title = article.title.toLowerCase();
        return !sportsKeywords.some(keyword => title.includes(keyword));
      })
      .slice(0, 3) // Solo 3 noticias por sección
      .map(article => ({
        title: article.title,
        source: article.source.name,
        url: article.url,
        publishedAt: new Date(article.publishedAt).toLocaleString('es-ES', {
          day: '2-digit',
          month: '2-digit',
          hour: '2-digit',
          minute: '2-digit'
        })
      }));

    return filteredArticles;
  } catch (error) {
    console.error(`Error obteniendo noticias de ${categoryName}:`, error.message);
    return []; // Devolver array vacío en caso de error
  }
}

module.exports = {
  getNews
};
