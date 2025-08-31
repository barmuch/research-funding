import { NextRequest, NextResponse } from 'next/server'
import connectDB from '@/lib/mongodb'
import Receipt from '@/models/Receipt'
import mongoose from 'mongoose'

// Debug endpoint to check receipts in database
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const workspaceId = searchParams.get('workspaceId')

    if (!workspaceId) {
      return NextResponse.json({ error: 'workspaceId required' }, { status: 400 })
    }

    await connectDB()

    // Convert workspaceId to ObjectId for MongoDB query
    const workspaceObjectId = new mongoose.Types.ObjectId(workspaceId)

    // Get all receipts for this workspace without any filtering
    const allReceipts = await Receipt.find({ workspaceId: workspaceObjectId }).lean()
    
    console.log('Debug - All receipts for workspace:', workspaceId)
    console.log('Debug - Receipt count:', allReceipts.length)
    console.log('Debug - Receipts:', allReceipts.map(r => ({
      id: r._id,
      fileName: r.fileName,
      createdAt: r.createdAt,
      workspaceId: r.workspaceId
    })))

    return NextResponse.json({
      success: true,
      workspaceId,
      count: allReceipts.length,
      receipts: allReceipts.map(r => ({
        id: r._id,
        fileName: r.fileName,
        originalName: r.originalName,
        createdAt: r.createdAt,
        workspaceId: r.workspaceId,
        uploadedBy: r.uploadedBy
      }))
    })

  } catch (error) {
    console.error('Debug endpoint error:', error)
    return NextResponse.json({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    }, { status: 500 })
  }
}
