/**
 * FileUpload Component with Signed URLs
 * 
 * Workflow:
 * 1. Get signed upload URL from server
 * 2. Upload file directly to Google Cloud Storage
 * 3. Call server to confirm and save metadata to DB
 * 
 * No client-side Firebase auth needed!
 */

'use client'

import { useState, useCallback, useRef } from 'react'
import { CloudArrowUpIcon, PhotoIcon, DocumentIcon } from '@heroicons/react/24/outline'
import { toast } from 'react-hot-toast'

interface FileUploadProps {
  workspaceId: string
  onUploadSuccess: (fileData: {
    storagePath: string
    fileName: string
    originalName: string
    mimeType: string
    size: number
  }) => void
  onUploadError?: (error: string) => void
  accept?: string
  maxSize?: number // in bytes
  className?: string
}

export default function FileUpload({
  workspaceId,
  onUploadSuccess,
  onUploadError,
  accept = 'image/*,application/pdf',
  maxSize = 10 * 1024 * 1024, // 10MB
  className = ''
}: FileUploadProps) {
  const [isUploading, setIsUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [dragActive, setDragActive] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const uploadFile = async (file: File) => {
    try {
      setIsUploading(true)
      setUploadProgress(0)

      // Step 1: Get signed upload URL from server
      const uploadUrlResponse = await fetch('/api/receipts/upload-url', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          workspaceId,
          fileName: file.name,
          mimeType: file.type,
          size: file.size
        }),
      })

      if (!uploadUrlResponse.ok) {
        const errorData = await uploadUrlResponse.json()
        throw new Error(errorData.message || 'Failed to get upload URL')
      }

      const { data: uploadData } = await uploadUrlResponse.json()
      setUploadProgress(25)

      // Step 2: Upload file directly to Google Cloud Storage using signed URL
      const uploadResponse = await fetch(uploadData.uploadUrl, {
        method: 'PUT',
        body: file,
        headers: {
          'Content-Type': file.type,
        },
      })

      if (!uploadResponse.ok) {
        throw new Error('Failed to upload file to storage')
      }

      setUploadProgress(75)

      // Step 3: Confirm upload and save metadata to database
      const confirmResponse = await fetch('/api/receipts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          workspaceId,
          fileName: uploadData.fileName,
          originalName: uploadData.originalName,
          mimeType: uploadData.mimeType,
          size: uploadData.size,
          storagePath: uploadData.storagePath,
        }),
      })

      if (!confirmResponse.ok) {
        const errorData = await confirmResponse.json()
        throw new Error(errorData.message || 'Failed to save receipt metadata')
      }

      setUploadProgress(100)
      toast.success('File uploaded successfully!')
      
      onUploadSuccess({
        storagePath: uploadData.storagePath,
        fileName: uploadData.fileName,
        originalName: uploadData.originalName,
        mimeType: uploadData.mimeType,
        size: uploadData.size
      })

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Upload failed'
      console.error('Upload error:', error)
      toast.error(errorMessage)
      onUploadError?.(errorMessage)
    } finally {
      setIsUploading(false)
      setUploadProgress(0)
    }
  }

  const validateFile = (file: File): string | null => {
    // Check file type
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
    if (!allowedTypes.includes(file.type)) {
      return 'Invalid file type. Only JPEG, PNG, WebP, and PDF are allowed.'
    }

    // Check file size
    if (file.size > maxSize) {
      const maxSizeMB = Math.round(maxSize / 1024 / 1024)
      return `File size cannot exceed ${maxSizeMB}MB.`
    }

    return null
  }

  const handleFiles = async (files: FileList) => {
    if (files.length === 0) return

    const file = files[0]
    const validationError = validateFile(file)

    if (validationError) {
      toast.error(validationError)
      onUploadError?.(validationError)
      return
    }

    await uploadFile(file)
  }

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)

    if (isUploading) return

    const files = e.dataTransfer.files
    handleFiles(files)
  }, [isUploading])

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(true)
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)
  }, [])

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      handleFiles(e.target.files)
    }
  }

  const openFileDialog = () => {
    if (!isUploading) {
      fileInputRef.current?.click()
    }
  }

  const getFileIcon = () => {
    if (accept.includes('image')) {
      return <PhotoIcon className="h-12 w-12 text-gray-400" />
    }
    return <DocumentIcon className="h-12 w-12 text-gray-400" />
  }

  return (
    <div className={className}>
      <div
        className={`
          relative border-2 border-dashed rounded-lg p-6 text-center transition-colors cursor-pointer
          ${dragActive 
            ? 'border-blue-400 bg-blue-50' 
            : 'border-gray-300 hover:border-gray-400'
          }
          ${isUploading ? 'pointer-events-none opacity-50' : ''}
        `}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onClick={openFileDialog}
      >
        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          accept={accept}
          onChange={handleFileInput}
          disabled={isUploading}
        />

        <div className="space-y-4">
          {isUploading ? (
            <div className="flex flex-col items-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
              <p className="mt-2 text-sm text-gray-600">
                Uploading... {uploadProgress}%
              </p>
              {uploadProgress > 0 && (
                <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
                  <div 
                    className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${uploadProgress}%` }}
                  ></div>
                </div>
              )}
            </div>
          ) : (
            <>
              <div className="flex justify-center">
                {dragActive ? (
                  <CloudArrowUpIcon className="h-12 w-12 text-blue-400" />
                ) : (
                  getFileIcon()
                )}
              </div>
              <div>
                <p className="text-lg font-medium text-gray-900">
                  {dragActive ? 'Drop your file here' : 'Upload receipt file'}
                </p>
                <p className="text-sm text-gray-600 mt-1">
                  {dragActive 
                    ? 'Release to upload' 
                    : 'Drag and drop or click to browse'
                  }
                </p>
                <p className="text-xs text-gray-500 mt-2">
                  Supports: JPEG, PNG, WebP, PDF (max {Math.round(maxSize / 1024 / 1024)}MB)
                </p>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
