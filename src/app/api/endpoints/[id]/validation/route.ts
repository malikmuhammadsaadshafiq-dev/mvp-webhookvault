import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@vercel/postgres';

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const endpointId = parseInt(params.id);
    const body = await request.json();
    const { hmacSecret, platformType } = body;
    
    if (isNaN(endpointId)) {
      return NextResponse.json({ error: 'Invalid endpoint ID' }, { status: 400 });
    }
    
    await sql`
      UPDATE endpoints 
      SET hmac_secret = ${hmacSecret || null}, platform_type = ${platformType || null}
      WHERE id = ${endpointId}
    `;
    
    return NextResponse.json({ success: true });
    
  } catch (error) {
    console.error('Update validation config error:', error);
    return NextResponse.json(
      { error: 'Failed to update validation configuration' }, 
      { status: 500 }
    );
  }
}