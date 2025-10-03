const mysql = require('mysql2/promise');
require('dotenv').config();

// Support both naming conventions for environment variables
const dbConfig = {
  host: process.env.MYSQL_HOST || process.env.DB_HOST || 'localhost',
  user: process.env.MYSQL_USER || process.env.DB_USER || 'root',
  password: process.env.MYSQL_PASSWORD || process.env.DB_PASSWORD || '',
  database: process.env.MYSQL_DB || process.env.DB_NAME || 'flash_tans_db',
  port: process.env.DB_PORT || 3306,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
};

console.log('Database configuration:', {
  host: dbConfig.host,
  user: dbConfig.user,
  database: dbConfig.database,
  port: dbConfig.port
});

// Create connection pool
const pool = mysql.createPool(dbConfig);

// Initialize database and tables
const initDatabase = async () => {
  let retries = 5;
  
  while (retries > 0) {
    try {
      const connection = await pool.getConnection();
      console.log('Successfully connected to database');
      
      // Create products table
      await connection.execute(`
        CREATE TABLE IF NOT EXISTS products (
          id VARCHAR(36) PRIMARY KEY,
          name VARCHAR(255) NOT NULL,
          price DECIMAL(10, 2) NOT NULL,
          description TEXT,
          image VARCHAR(255) DEFAULT '/images/placeholder.jpg',
          stock INT DEFAULT 0,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        )
      `);

      // Create customers table
      await connection.execute(`
        CREATE TABLE IF NOT EXISTS customers (
          id VARCHAR(36) PRIMARY KEY,
          name VARCHAR(255) NOT NULL,
          email VARCHAR(255) NOT NULL,
          address TEXT,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Create orders table
      await connection.execute(`
        CREATE TABLE IF NOT EXISTS orders (
          id VARCHAR(36) PRIMARY KEY,
          customer_id VARCHAR(36),
          total DECIMAL(10, 2) NOT NULL,
          status VARCHAR(50) DEFAULT 'pending',
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (customer_id) REFERENCES customers(id)
        )
      `);

      // Create order_items table
      await connection.execute(`
        CREATE TABLE IF NOT EXISTS order_items (
          id VARCHAR(36) PRIMARY KEY,
          order_id VARCHAR(36),
          product_id VARCHAR(36),
          product_name VARCHAR(255),
          price DECIMAL(10, 2),
          quantity INT,
          subtotal DECIMAL(10, 2),
          FOREIGN KEY (order_id) REFERENCES orders(id),
          FOREIGN KEY (product_id) REFERENCES products(id)
        )
      `);

      // Insert sample products if table is empty
      const [rows] = await connection.execute('SELECT COUNT(*) as count FROM products');
      if (rows[0].count === 0) {
        const sampleProducts = [
          {
            id: '1',
            name: 'Buckets',
            price: 29.99,
            description: 'Amazon S3 Buckets for scalable storage',
            stock: 50
          },
          {
            id: '2',
            name: 'Load Balancers',
            price: 34.99,
            description: 'Customizable load balancers for your applications',
            stock: 30
          },
          {
            id: '3',
            name: 'Microsoft Azure',
            price: 24.99,
            description: 'Cloud computing services for building, testing, and deploying applications',
            stock: 25
          }
        ];

        for (const product of sampleProducts) {
          await connection.execute(
            'INSERT INTO products (id, name, price, description, stock) VALUES (?, ?, ?, ?, ?)',
            [product.id, product.name, product.price, product.description, product.stock]
          );
        }
        console.log('Sample products inserted');
      }

      connection.release();
      console.log('Database initialized successfully');
      break; // Success, exit retry loop
      
    } catch (error) {
      console.error('Database initialization error:', error.message);
      retries--;
      
      if (retries === 0) {
        console.error('Failed to connect to database after 5 attempts');
        process.exit(1);
      }
      
      console.log(`Retrying... (${retries} attempts left)`);
      await new Promise(resolve => setTimeout(resolve, 5000)); // Wait 5 seconds before retry
    }
  }
};

module.exports = { pool, initDatabase };