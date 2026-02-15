import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@vercel/postgres';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string; requestId: string } }
) {
  try {
    const requestId = parseInt(params.requestId);
    
    if (isNaN(requestId)) {
      return NextResponse.json({ error: 'Invalid request ID' }, { status: 400 });
    }
    
    const result = await sql`
      SELECT * FROM webhook_requests WHERE id = ${requestId}
    `;
    
    if (result.rowCount === 0) {
      return NextResponse.json({ error: 'Request not found' }, { status: 404 });
    }
    
    return NextResponse.json(result.rows[0]);
    
  } catch (error) {
    console.error('Fetch request detail error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch request details' }, 
      { status: 500 }
    );
  }
}