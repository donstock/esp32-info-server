const axios = require('axios');

// Usaremos una API pública alternativa ya que Yahoo Finance API oficial es de pago
// API de Twelve Data (tiene plan gratuito) o podemos usar scrapers públicos

async function getStocks() {
  try {
    // Obtener datos de múltiples fuentes para mayor confiabilidad
    const stocks = await Promise.all([
      getStockData('IBEX', '^IBEX'),
      getStockData('EUROSTOXX', '^STOXX50E'),
      getStockData('SP500', '^GSPC'),
      getForexData('EURUSD')
    ]);

    return {
      ibex35: stocks[0],
      eurostoxx: stocks[1],
      sp500: stocks[2],
      eur_usd: stocks[3],
      timestamp: new Date().toISOString()
    };
  } catch (error) {
    console.error('Error obteniendo datos de bolsa:', error.message);
    throw new Error('No se pudieron obtener los datos de bolsa');
  }
}

async function getStockData(name, symbol) {
  try {
    // Usar Yahoo Finance query API (gratuita y sin límites estrictos)
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${symbol}`;
    
    const response = await axios.get(url, {
      params: {
        interval: '1d',
        range: '2d'
      },
      headers: {
        'User-Agent': 'Mozilla/5.0'
      }
    });

    const result = response.data.chart.result[0];
    const quote = result.indicators.quote[0];
    const meta = result.meta;

    const currentPrice = meta.regularMarketPrice || quote.close[quote.close.length - 1];
    const previousClose = meta.previousClose || quote.close[quote.close.length - 2];
    const change = currentPrice - previousClose;
    const changePercent = (change / previousClose) * 100;

    return {
      name: name,
      symbol: symbol,
      price: currentPrice.toFixed(2),
      change: change.toFixed(2),
      changePercent: changePercent.toFixed(2),
      currency: meta.currency || 'EUR',
      marketState: meta.marketState // pre, regular, post, closed
    };
  } catch (error) {
    console.error(`Error obteniendo ${name}:`, error.message);
    return {
      name: name,
      symbol: symbol,
      price: 'N/A',
      change: '0',
      changePercent: '0',
      currency: 'EUR',
      marketState: 'closed',
      error: true
    };
  }
}

async function getForexData(pair) {
  try {
    const url = 'https://query1.finance.yahoo.com/v8/finance/chart/EURUSD=X';
    
    const response = await axios.get(url, {
      params: {
        interval: '1d',
        range: '2d'
      },
      headers: {
        'User-Agent': 'Mozilla/5.0'
      }
    });

    const result = response.data.chart.result[0];
    const quote = result.indicators.quote[0];
    const meta = result.meta;

    const currentPrice = meta.regularMarketPrice || quote.close[quote.close.length - 1];
    const previousClose = meta.previousClose || quote.close[quote.close.length - 2];
    const change = currentPrice - previousClose;
    const changePercent = (change / previousClose) * 100;

    return {
      name: 'EUR/USD',
      pair: pair,
      rate: currentPrice.toFixed(4),
      change: change.toFixed(4),
      changePercent: changePercent.toFixed(2),
      marketState: meta.marketState
    };
  } catch (error) {
    console.error('Error obteniendo EUR/USD:', error.message);
    return {
      name: 'EUR/USD',
      pair: pair,
      rate: 'N/A',
      change: '0',
      changePercent: '0',
      marketState: 'closed',
      error: true
    };
  }
}

module.exports = {
  getStocks
};
