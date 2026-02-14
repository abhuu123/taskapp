const mysql = require('mysql2/promise');

class Database {
  constructor() {
    this.pool = null;
    this.init();
  }

  init() {
    const dbConfig = {
      host: process.env.DB_HOST || 'mysql',
      user: process.env.DB_USER || 'appuser',
      password: process.env.DB_PASSWORD || 'apppass',
      database: process.env.DB_NAME || 'taskdb',
      port: process.env.DB_PORT || 3306,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      acquireTimeout: 60000,
      timeout: 60000,
      reconnect: true
    };

    console.log('📊 Database configuration:', {
      host: dbConfig.host,
      user: dbConfig.user,
      database: dbConfig.database,
      port: dbConfig.port
    });

    this.pool = mysql.createPool(dbConfig);
    
    // Test connection
    this.testConnection();
  }

  async testConnection() {
    let retries = 5;
    while (retries > 0) {
      try {
        const connection = await this.pool.getConnection();
        console.log('✅ Connected to MySQL database successfully');
        connection.release();
        break;
      } catch (err) {
        console.error(`❌ Database connection failed (${retries} retries left):`, err.message);
        retries--;
        
        if (retries === 0) {
          console.error('💥 Could not connect to database after multiple attempts');
          break;
        }
        
        // Wait 5 seconds before retrying
        await new Promise(resolve => setTimeout(resolve, 5000));
      }
    }
  }

  async healthCheck() {
    try {
      const [rows] = await this.pool.execute('SELECT 1 as health_check');
      return { status: 'healthy', details: 'Database connection is working' };
    } catch (error) {
      return { status: 'unhealthy', details: error.message };
    }
  }

  getPool() {
    return this.pool;
  }
}

// Create and export a singleton instance
module.exports = new Database();
