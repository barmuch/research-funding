import { NextRequest, NextResponse } from 'next/server'
import connectDB from '@/lib/mongodb'
import Receipt from '@/models/Receipt'
import { getReceiptsSchema, createReceiptSchema } from '@/lib/validations/receipt'
import { verifyWorkspaceAccess } from '@/lib/middleware/workspace-auth'
import { createErrorResponse, createSuccessResponse } from '@/lib/api-response'

// GET /api/receipts?workspaceId=...&limit=...&offset=... - Get receipts for workspace
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const workspaceId = searchParams.get('workspaceId')
    const limit = searchParams.get('limit')
    const offset = searchParams.get('offset')

    // Validate query parameters
    const validation = getReceiptsSchema.safeParse({ workspaceId, limit, offset })
    if (!validation.success) {
      return createErrorResponse('Validation failed', 400, validation.error.flatten().fieldErrors)
    }

    const { workspaceId: validWorkspaceId, limit: validLimit, offset: validOffset } = validation.data

    // Verify workspace access
    const accessCheck = await verifyWorkspaceAccess(request, validWorkspaceId)
    if (!accessCheck.success) {
      return createErrorResponse(accessCheck.message, accessCheck.status)
    }

    // Connect to database
    await connectDB()

    // Get receipts and total count
    const [receipts, total] = await Promise.all([
      Receipt.getReceiptsByWorkspace(validWorkspaceId, validLimit, validOffset),
      Receipt.getReceiptCount(validWorkspaceId)
    ])

    console.log('Receipts found:', receipts.length, 'Total:', total)

    // Transform receipts for response
    const transformedReceipts = receipts.map(receipt => ({
      id: (receipt._id as any).toString(),
      workspaceId: (receipt.workspaceId as any).toString(),
      fileName: receipt.fileName,
      originalName: receipt.originalName,
      mimeType: receipt.mimeType,
      size: receipt.size,
      storagePath: receipt.storagePath,
      ocrText: receipt.ocrText,
      parsedItems: receipt.parsedItems,
      uploadedBy: {
        id: (receipt.uploadedBy as any)._id.toString(),
        name: (receipt.uploadedBy as any).name,
        email: (receipt.uploadedBy as any).email
      },
      uploadedAt: receipt.uploadedAt.toISOString(),
      createdAt: receipt.createdAt.toISOString(),
      updatedAt: receipt.updatedAt.toISOString()
    }))

    const hasMore = validOffset + validLimit < total

    return createSuccessResponse('Receipts retrieved successfully', {
      receipts: transformedReceipts,
      pagination: {
        total,
        limit: validLimit,
        offset: validOffset,
        hasMore
      }
    })

  } catch (error) {
    console.error('GET /api/receipts error:', error)
    return createErrorResponse('Failed to retrieve receipts', 500)
  }
}

// POST /api/receipts/confirm - Create receipt after upload (called from expenses flow)
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    // Validate input
    const validation = createReceiptSchema.safeParse(body)
    if (!validation.success) {
      return createErrorResponse('Validation failed', 400, validation.error.flatten().fieldErrors)
    }

    const validatedData = validation.data

    // Verify workspace access
    const accessCheck = await verifyWorkspaceAccess(request, validatedData.workspaceId)
    if (!accessCheck.success) {
      return createErrorResponse(accessCheck.message, accessCheck.status)
    }

    // Connect to database
    await connectDB()

    // Create receipt
    const receipt = new Receipt({
      ...validatedData,
      uploadedBy: accessCheck.data.user.userId,
      uploadedAt: new Date()
    })

    await receipt.save()

    // Populate for response
    await receipt.populate('uploadedBy', 'name email')

    return createSuccessResponse('Receipt saved successfully', {
      receipt: {
        id: (receipt._id as any).toString(),
        workspaceId: (receipt.workspaceId as any).toString(),
        fileName: receipt.fileName,
        originalName: receipt.originalName,
        mimeType: receipt.mimeType,
        size: receipt.size,
        storagePath: receipt.storagePath,
        ocrText: receipt.ocrText,
        parsedItems: receipt.parsedItems,
        uploadedBy: {
          id: (receipt.uploadedBy as any)._id.toString(),
          name: (receipt.uploadedBy as any).name,
          email: (receipt.uploadedBy as any).email
        },
        uploadedAt: receipt.uploadedAt.toISOString(),
        createdAt: receipt.createdAt.toISOString(),
        updatedAt: receipt.updatedAt.toISOString()
      }
    })

  } catch (error) {
    console.error('POST /api/receipts error:', error)
    return createErrorResponse('Failed to save receipt', 500)
  }
}
