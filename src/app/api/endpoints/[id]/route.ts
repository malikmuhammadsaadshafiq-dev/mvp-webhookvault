import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@vercel/postgres';

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const id = parseInt(params.id);
    
    if (isNaN(id)) {
      return NextResponse.json({ error: 'Invalid ID' }, { status: 400 });
    }
    
    await sql`DELETE FROM endpoints WHERE id = ${id}`;
    
    return NextResponse.json({ success: true }, { status: 200 });
    
  } catch (error) {
    console.error('Delete endpoint error:', error);
    return NextResponse.json(
      { error: 'Failed to delete endpoint' }, 
      { status: 500 }
    );
  }
}