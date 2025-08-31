import { NextRequest, NextResponse } from 'next/server'
import { uploadReceiptFileAdmin } from '@/lib/storageCloudinary'
import { verifyWorkspaceAccess } from '@/lib/middleware/workspace-auth'
import { createErrorResponse, createSuccessResponse } from '@/lib/api-response'

// POST /api/receipts/upload - Upload receipt file to Cloudinary
export async function POST(request: NextRequest) {
  try {
    // Parse multipart form data
    const formData = await request.formData()
    const file = formData.get('file') as File
    const workspaceId = formData.get('workspaceId') as string
    const receiptId = formData.get('receiptId') as string

    // Validate required fields
    if (!file) {
      return createErrorResponse('No file provided', 400)
    }

    if (!workspaceId) {
      return createErrorResponse('Workspace ID is required', 400)
    }

    if (!receiptId) {
      return createErrorResponse('Receipt ID is required', 400)
    }

    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
    if (!allowedTypes.includes(file.type)) {
      return createErrorResponse('Invalid file type. Only JPEG, PNG, WebP, and PDF are allowed', 400)
    }

    // Validate file size (10MB limit)
    const maxSize = 10 * 1024 * 1024 // 10MB
    if (file.size > maxSize) {
      return createErrorResponse('File size cannot exceed 10MB', 400)
    }

    // Verify workspace access
    const accessCheck = await verifyWorkspaceAccess(request, workspaceId)
    if (!accessCheck.success) {
      return createErrorResponse(accessCheck.message, accessCheck.status)
    }

    // Convert file to buffer
    const fileBuffer = Buffer.from(await file.arrayBuffer())

    // Upload file to Firebase Storage using Admin SDK
    const { downloadURL, storagePath } = await uploadReceiptFileAdmin(
      fileBuffer,
      file.name,
      file.type,
      workspaceId,
      receiptId
    )

    return createSuccessResponse('File uploaded successfully', {
      downloadURL,
      storagePath,
      fileName: file.name,
      originalName: file.name,
      mimeType: file.type,
      size: file.size
    })

  } catch (error) {
    console.error('POST /api/receipts/upload error:', error)
    return createErrorResponse('Failed to upload file', 500)
  }
}
