import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@vercel/postgres';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { requestId, targetUrl, headerOverrides = {}, methodOverride, payload } = body;
    
    if (!requestId || !targetUrl) {
      return NextResponse.json(
        { error: 'Missing requestId or targetUrl' },
        { status: 400 }
      );
    }
    
    const result = await sql`
      SELECT * FROM webhook_requests WHERE id = ${requestId}
    `;
    
    if (result.rowCount === 0) {
      return NextResponse.json({ error: 'Request not found' }, { status: 404 });
    }
    
    const originalRequest = result.rows[0];
    
    const headers: Record<string, string> = {
      ...originalRequest.headers,
      ...headerOverrides,
      'X-Replayed-From': 'WebhookVault',
      'X-Original-Timestamp': originalRequest.timestamp
    };
    
    delete headers['host'];
    delete headers['content-length'];
    delete headers['connection'];
    delete headers['keep-alive'];
    
    const method = methodOverride || originalRequest.method;
    const bodyToSend = payload !== undefined ? payload : originalRequest.body;
    
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000);
    
    try {
      const response = await fetch(targetUrl, {
        method,
        headers,
        body: ['GET', 'HEAD'].includes(method.toUpperCase()) ? undefined : bodyToSend,
        signal: controller.signal
      });
      
      clearTimeout(timeoutId);
      
      const responseBody = await response.text();
      
      return NextResponse.json({
        success: response.ok,
        status: response.status,
        statusText: response.statusText,
        headers: Object.fromEntries(response.headers.entries()),
        body: responseBody.substring(0, 10000)
      });
      
    } catch (fetchError) {
      clearTimeout(timeoutId);
      if (fetchError instanceof Error && fetchError.name === 'AbortError') {
        return NextResponse.json(
          { error: 'Request timeout (30s)' }, 
          { status: 504 }
        );
      }
      throw fetchError;
    }
    
  } catch (error) {
    console.error('Replay error:', error);
    return NextResponse.json(
      { error: 'Failed to replay request' }, 
      { status: 500 }
    );
  }
}