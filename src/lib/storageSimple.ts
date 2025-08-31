/**
 * Simplified Storage Utilities for Development
 * 
 * This approach uses client-side Firebase SDK with server-side metadata management
 * Works without service account credentials for development
 */

import { storage } from '@/lib/firebase'
import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage'
import { v4 as uuidv4 } from 'uuid'

/**
 * Upload file using client-side Firebase SDK
 * @param file - The file to upload
 * @param workspaceId - The workspace ID for organizing files
 * @returns Promise<{downloadURL: string, storagePath: string}>
 */
export async function uploadFileToStorage(
  file: File,
  workspaceId: string
): Promise<{ downloadURL: string; storagePath: string }> {
  try {
    // Create unique filename
    const timestamp = Date.now()
    const uuid = uuidv4().slice(0, 8)
    const fileExtension = file.name.split('.').pop() || 'unknown'
    const fileName = `receipt_${timestamp}_${uuid}.${fileExtension}`
    
    // Storage path for organization
    const storagePath = `receipts/${workspaceId}/${fileName}`
    
    // Create storage reference
    const storageRef = ref(storage, storagePath)
    
    // Upload file
    const snapshot = await uploadBytes(storageRef, file)
    
    // Get download URL
    const downloadURL = await getDownloadURL(snapshot.ref)

    return {
      downloadURL,
      storagePath
    }
  } catch (error) {
    console.error('Error uploading file:', error)
    throw new Error('Failed to upload file to storage')
  }
}

/**
 * Delete file from Firebase Storage
 * @param storagePath - The storage path of the file to delete
 * @returns Promise<void>
 */
export async function deleteFile(storagePath: string): Promise<void> {
  try {
    const storageRef = ref(storage, storagePath)
    await deleteObject(storageRef)
  } catch (error) {
    console.error('Error deleting file:', error)
    throw new Error('Failed to delete file from storage')
  }
}

/**
 * Get download URL from storage path
 * @param storagePath - The storage path of the file
 * @returns Promise<string> - The download URL
 */
export async function getDownloadURL_Simple(storagePath: string): Promise<string> {
  try {
    const storageRef = ref(storage, storagePath)
    const downloadURL = await getDownloadURL(storageRef)
    return downloadURL
  } catch (error) {
    console.error('Error getting download URL:', error)
    throw new Error('Failed to get file URL from storage')
  }
}
