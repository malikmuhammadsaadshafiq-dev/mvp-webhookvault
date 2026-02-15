import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@vercel/postgres';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const endpointId = parseInt(params.id);
    const { searchParams } = new URL(request.url);
    
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '50');
    const status = searchParams.get('status');
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    
    if (isNaN(endpointId)) {
      return NextResponse.json({ error: 'Invalid endpoint ID' }, { status: 400 });
    }
    
    let countQuery = sql`SELECT COUNT(*) FROM webhook_requests WHERE endpoint_id = ${endpointId}`;
    let dataQuery = sql`
      SELECT id, headers, query_params, ip_address, timestamp, method, 
             content_type, validation_status, checksum, 
             LEFT(body, 1000) as body_preview
      FROM webhook_requests 
      WHERE endpoint_id = ${endpointId}
    `;
    
    if (status && status !== 'all') {
      countQuery = sql`${countQuery} AND validation_status = ${status}`;
      dataQuery = sql`${dataQuery} AND validation_status = ${status}`;
    }
    
    if (startDate) {
      countQuery = sql`${countQuery} AND timestamp >= ${startDate}`;
      dataQuery = sql`${dataQuery} AND timestamp >= ${startDate}`;
    }
    
    if (endDate) {
      countQuery = sql`${countQuery} AND timestamp <= ${endDate}`;
      dataQuery = sql`${dataQuery} AND timestamp <= ${endDate}`;
    }
    
    const countResult = await countQuery;
    const total = parseInt(countResult.rows[0].count);
    
    const offset = (page - 1) * limit;
    const requests = await sql`
      ${dataQuery}
      ORDER BY timestamp DESC
      LIMIT ${limit}
      OFFSET ${offset}
    `;
    
    return NextResponse.json({
      requests: requests.rows,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
    
  } catch (error) {
    console.error('Fetch requests error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch requests' }, 
      { status: 500 }
    );
  }
}