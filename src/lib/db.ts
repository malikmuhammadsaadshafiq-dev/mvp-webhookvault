import { sql } from '@vercel/postgres';

export async function setupDatabase() {
  try {
    await sql`
      CREATE TABLE IF NOT EXISTS endpoints (
        id SERIAL PRIMARY KEY,
        uuid UUID UNIQUE DEFAULT gen_random_uuid(),
        created_at TIMESTAMP DEFAULT NOW(),
        expires_at TIMESTAMP,
        hmac_secret TEXT,
        platform_type VARCHAR(50),
        user_id VARCHAR(255) DEFAULT 'anonymous'
      )
    `;
    
    await sql`
      CREATE TABLE IF NOT EXISTS webhook_requests (
        id SERIAL PRIMARY KEY,
        endpoint_id INTEGER REFERENCES endpoints(id) ON DELETE CASCADE,
        headers JSONB NOT NULL DEFAULT '{}',
        body TEXT,
        query_params JSONB DEFAULT '{}',
        ip_address VARCHAR(45),
        timestamp TIMESTAMP DEFAULT NOW(),
        method VARCHAR(10),
        content_type VARCHAR(255),
        validation_status VARCHAR(50) DEFAULT 'none',
        validation_error TEXT,
        checksum VARCHAR(64)
      )
    `;
    
    console.log('Database setup complete');
  } catch (error) {
    console.error('Database setup error:', error);
  }
}