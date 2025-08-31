/**
 * Firebase Storage Utilities with Signed URLs
 * 
 * Setup Notes:
 * - Uses server-side Firebase Admin SDK for secure operations
 * - Generates signed URLs for client uploads (no client auth needed)
 * - Private bucket with time-limited access
 */

import { getGoogleCloudStorage, getFirebaseAdminStorage } from '@/lib/firebaseAdmin'
import { v4 as uuidv4 } from 'uuid'

/**
 * Generate a signed URL for file upload
 * @param workspaceId - The workspace ID for organizing files
 * @param originalFileName - Original file name for extension
 * @param mimeType - File MIME type
 * @returns Promise<{uploadUrl: string, storagePath: string}>
 */
export async function generateUploadSignedUrl(
  workspaceId: string,
  originalFileName: string,
  mimeType: string
): Promise<{ uploadUrl: string; storagePath: string }> {
  try {
    const storage = getGoogleCloudStorage()
    const bucketName = process.env.FIREBASE_STORAGE_BUCKET!
    
    // Create unique filename
    const timestamp = Date.now()
    const uuid = uuidv4().slice(0, 8)
    const fileExtension = originalFileName.split('.').pop() || 'unknown'
    const fileName = `receipt_${timestamp}_${uuid}.${fileExtension}`
    
    // Storage path for organization
    const storagePath = `receipts/${workspaceId}/${fileName}`
    
    // Generate signed URL for upload (PUT)
    const bucket = storage.bucket(bucketName)
    const file = bucket.file(storagePath)
    
    const [uploadUrl] = await file.getSignedUrl({
      version: 'v4',
      action: 'write',
      expires: Date.now() + 15 * 60 * 1000, // 15 minutes
      contentType: mimeType,
      extensionHeaders: {
        'x-goog-content-length-range': '0,10485760' // 10MB limit
      }
    })

    return {
      uploadUrl,
      storagePath
    }
  } catch (error) {
    console.error('Error generating upload signed URL:', error)
    throw new Error('Failed to generate upload URL')
  }
}

/**
 * Generate a signed URL for file download/read
 * @param storagePath - The storage path of the file
 * @returns Promise<string> - The signed download URL
 */
export async function generateDownloadSignedUrl(storagePath: string): Promise<string> {
  try {
    const storage = getGoogleCloudStorage()
    const bucketName = process.env.FIREBASE_STORAGE_BUCKET!
    
    const bucket = storage.bucket(bucketName)
    const file = bucket.file(storagePath)
    
    // Check if file exists
    const [exists] = await file.exists()
    if (!exists) {
      throw new Error('File not found in storage')
    }
    
    // Generate signed URL for download (GET)
    const [downloadUrl] = await file.getSignedUrl({
      version: 'v4',
      action: 'read',
      expires: Date.now() + 60 * 60 * 1000 // 1 hour
    })

    return downloadUrl
  } catch (error) {
    console.error('Error generating download signed URL:', error)
    throw new Error('Failed to generate download URL')
  }
}

/**
 * Delete file from Firebase Storage
 * @param storagePath - The storage path of the file to delete
 * @returns Promise<void>
 */
export async function deleteFile(storagePath: string): Promise<void> {
  try {
    const adminStorage = getFirebaseAdminStorage()
    const bucket = adminStorage.bucket()
    const file = bucket.file(storagePath)
    
    // Check if file exists before attempting delete
    const [exists] = await file.exists()
    if (exists) {
      await file.delete()
    }
  } catch (error) {
    console.error('Error deleting file:', error)
    throw new Error('Failed to delete file from storage')
  }
}

/**
 * Get file metadata
 * @param storagePath - The storage path of the file
 * @returns Promise<{size: number, contentType: string, timeCreated: string}>
 */
export async function getFileMetadata(storagePath: string): Promise<{
  size: number
  contentType: string
  timeCreated: string
}> {
  try {
    const adminStorage = getFirebaseAdminStorage()
    const bucket = adminStorage.bucket()
    const file = bucket.file(storagePath)
    
    const [metadata] = await file.getMetadata()
    
    return {
      size: typeof metadata.size === 'string' ? parseInt(metadata.size) : (metadata.size || 0),
      contentType: metadata.contentType || 'application/octet-stream',
      timeCreated: metadata.timeCreated || new Date().toISOString()
    }
  } catch (error) {
    console.error('Error getting file metadata:', error)
    throw new Error('Failed to get file metadata')
  }
}

/**
 * Check if file exists in storage
 * @param storagePath - The storage path of the file
 * @returns Promise<boolean>
 */
export async function fileExists(storagePath: string): Promise<boolean> {
  try {
    const adminStorage = getFirebaseAdminStorage()
    const bucket = adminStorage.bucket()
    const file = bucket.file(storagePath)
    
    const [exists] = await file.exists()
    return exists
  } catch (error) {
    console.error('Error checking file existence:', error)
    return false
  }
}
