import { NextRequest, NextResponse } from 'next/server'
import cloudinary from '@/lib/cloudinary'

// Simple test endpoint to verify Cloudinary configuration
export async function GET() {
  try {
    // Test Cloudinary connection by getting account info
    const result = await cloudinary.api.ping()
    
    return NextResponse.json({ 
      success: true, 
      message: 'Cloudinary connection successful',
      data: result 
    })
  } catch (error) {
    console.error('Cloudinary test error:', error)
    return NextResponse.json({ 
      success: false, 
      message: 'Cloudinary connection failed',
      error: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}
