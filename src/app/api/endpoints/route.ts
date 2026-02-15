import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@vercel/postgres';
import { generateUUID } from '@/lib/utils';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { ttlHours, hmacSecret, platformType } = body;
    
    const uuid = generateUUID();
    const expiresAt = ttlHours ? new Date(Date.now() + ttlHours * 60 * 60 * 1000) : null;
    
    const result = await sql`
      INSERT INTO endpoints (uuid, expires_at, hmac_secret, platform_type)
      VALUES (${uuid}, ${expiresAt}, ${hmacSecret || null}, ${platformType || null})
      RETURNING id, uuid, created_at, expires_at
    `;
    
    const endpoint = result.rows[0];
    
    return NextResponse.json({
      id: endpoint.id,
      uuid: endpoint.uuid,
      url: `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/webhook/${endpoint.uuid}`,
      createdAt: endpoint.created_at,
      expiresAt: endpoint.expires_at
    }, { status: 201 });
    
  } catch (error) {
    console.error('Create endpoint error:', error);
    return NextResponse.json(
      { error: 'Failed to create endpoint' }, 
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
    const result = await sql`
      SELECT id, uuid, created_at, expires_at, hmac_secret, platform_type
      FROM endpoints 
      ORDER BY created_at DESC
    `;
    
    return NextResponse.json(result.rows);
    
  } catch (error) {
    console.error('List endpoints error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch endpoints' }, 
      { status: 500 }
    );
  }
}