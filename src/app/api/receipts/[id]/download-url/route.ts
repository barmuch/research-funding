/**
 * API: Get download URL for file (Cloudinary version)
 * 
 * GET /api/receipts/[id]/download-url?storagePath=...&workspaceId=...
 * Returns: { downloadURL: string }
 */

import { NextRequest, NextResponse } from 'next/server'
import { getOptimizedImageUrl } from '@/lib/cloudinary-client'
import { verifyWorkspaceAccess } from '@/lib/middleware/workspace-auth'
import { createErrorResponse, createSuccessResponse } from '@/lib/api-response'

// GET /api/receipts/[id]/download-url - Get download URL for receipt file
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: receiptId } = await params
    const { searchParams } = new URL(request.url)
    const storagePath = searchParams.get('storagePath')
    const workspaceId = searchParams.get('workspaceId')

    if (!storagePath) {
      return createErrorResponse('Storage path is required', 400)
    }

    if (!workspaceId) {
      return createErrorResponse('Workspace ID is required', 400)
    }

    // Verify workspace access
    const accessCheck = await verifyWorkspaceAccess(request, workspaceId)
    if (!accessCheck.success) {
      return createErrorResponse(accessCheck.message, accessCheck.status)
    }

    // Get optimized image URL from Cloudinary using public ID (storagePath)
    const downloadURL = getOptimizedImageUrl(storagePath)

    return createSuccessResponse('Download URL retrieved successfully', {
      downloadURL
    })

  } catch (error) {
    console.error('GET /api/receipts/[id]/download-url error:', error)
    return createErrorResponse('Failed to get download URL', 500)
  }
}
