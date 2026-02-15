import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@vercel/postgres';
import { validateHMAC, generateChecksum } from '@/lib/utils';

export async function POST(
  request: NextRequest,
  { params }: { params: { uuid: string } }
) {
  try {
    const { uuid } = params;
    
    const endpointResult = await sql`
      SELECT * FROM endpoints WHERE uuid = ${uuid}
    `;
    
    if (endpointResult.rowCount === 0) {
      return NextResponse.json({ error: 'Endpoint not found' }, { status: 404 });
    }
    
    const endpoint = endpointResult.rows[0];
    
    if (endpoint.expires_at && new Date(endpoint.expires_at) < new Date()) {
      return NextResponse.json({ error: 'Endpoint expired' }, { status: 410 });
    }
    
    const headers: Record<string, string> = {};
    request.headers.forEach((value, key) => {
      headers[key.toLowerCase()] = value;
    });
    
    const rawBody = await request.text();
    const queryParams: Record<string, string> = {};
    const url = new URL(request.url);
    url.searchParams.forEach((value, key) => {
      queryParams[key] = value;
    });
    
    const ip = request.headers.get('x-forwarded-for') || 
               request.headers.get('x-real-ip') || 
               'unknown';
    const method = request.method;
    const contentType = headers['content-type'] || 'application/octet-stream';
    
    const checksum = generateChecksum(rawBody);
    
    let validationStatus = 'none';
    let validationError = null;
    
    if (endpoint.hmac_secret && endpoint.platform_type) {
      const signature = getSignatureHeader(headers, endpoint.platform_type);
      
      if (!signature) {
        validationStatus = 'invalid';
        validationError = 'Missing signature header';
      } else {
        const isValid = validateHMAC(
          rawBody,
          signature,
          endpoint.hmac_secret,
          endpoint.platform_type,
          headers
        );
        
        validationStatus = isValid ? 'valid' : 'invalid';
        if (!isValid) {
          validationError = 'HMAC signature verification failed';
        }
      }
    }
    
    await sql`
      INSERT INTO webhook_requests (
        endpoint_id, headers, body, query_params, ip_address, 
        method, content_type, validation_status, validation_error, checksum
      ) VALUES (
        ${endpoint.id}, 
        ${JSON.stringify(headers)}::jsonb, 
        ${rawBody}, 
        ${JSON.stringify(queryParams)}::jsonb, 
        ${ip}, 
        ${method}, 
        ${contentType}, 
        ${validationStatus}, 
        ${validationError}, 
        ${checksum}
      )
    `;
    
    return NextResponse.json({ 
      success: true, 
      message: 'Webhook captured',
      validation: validationStatus 
    }, { status: 200 });
    
  } catch (error) {
    console.error('Webhook capture error:', error);
    return NextResponse.json(
      { error: 'Internal server error' }, 
      { status: 500 }
    );
  }
}

function getSignatureHeader(headers: Record<string, string>, platform: string): string {
  switch (platform) {
    case 'stripe':
      return headers['stripe-signature'] || '';
    case 'github':
      return headers['x-hub-signature-256'] || '';
    case 'shopify':
      return headers['x-shopify-hmac-sha256'] || '';
    default:
      return headers['x-signature'] || headers['signature'] || '';
  }
}