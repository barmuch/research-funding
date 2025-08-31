'use client'

import { useState, useEffect } from 'react'
import { XMarkIcon } from '@heroicons/react/24/outline'
import { getOptimizedImageUrl } from '@/lib/cloudinary-client'

interface ReceiptPreviewProps {
  receiptId: string
  workspaceId: string
  storagePath: string
  originalName: string
  mimeType: string
  isOpen: boolean
  onClose: () => void
}

export default function ReceiptPreview({ 
  receiptId,
  workspaceId,
  storagePath, 
  originalName, 
  mimeType, 
  isOpen, 
  onClose 
}: ReceiptPreviewProps) {
  const [imageUrl, setImageUrl] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!isOpen || !storagePath) return

    const loadImage = async () => {
      try {
        setLoading(true)
        setError(null)
        
        // If storagePath is already a full URL, use it directly
        if (storagePath.startsWith('http')) {
          setImageUrl(storagePath)
        } else {
          // Generate Cloudinary URL directly from public ID (storagePath)
          const cloudinaryUrl = getOptimizedImageUrl(storagePath)
          setImageUrl(cloudinaryUrl)
        }
      } catch (err) {
        console.error('Error loading receipt image:', err)
        setError('Failed to load image')
      } finally {
        setLoading(false)
      }
    }

    loadImage()
  }, [isOpen, storagePath, receiptId, workspaceId])

  if (!isOpen) return null

  const isImage = mimeType.startsWith('image/')
  const isPdf = mimeType === 'application/pdf'

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex min-h-screen items-center justify-center p-4">
        {/* Backdrop */}
        <div 
          className="fixed inset-0 bg-black bg-opacity-75 transition-opacity"
          onClick={onClose}
        />
        
        {/* Modal */}
        <div className="relative bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b">
            <h3 className="text-lg font-medium text-gray-900 truncate">
              {originalName}
            </h3>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500 rounded-lg p-1"
            >
              <XMarkIcon className="w-6 h-6" />
            </button>
          </div>
          
          {/* Content */}
          <div className="p-4">
            {loading && (
              <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
              </div>
            )}
            
            {error && (
              <div className="flex items-center justify-center h-64">
                <div className="text-center">
                  <p className="text-red-600 mb-2">{error}</p>
                  <button
                    onClick={() => window.location.reload()}
                    className="text-blue-600 hover:text-blue-800 underline"
                  >
                    Try again
                  </button>
                </div>
              </div>
            )}
            
            {imageUrl && !loading && !error && (
              <div className="max-h-[70vh] overflow-auto">
                {isImage ? (
                  <img
                    src={imageUrl}
                    alt={originalName}
                    className="max-w-full h-auto mx-auto rounded-lg"
                    style={{ maxHeight: '70vh' }}
                  />
                ) : isPdf ? (
                  <div className="text-center space-y-4">
                    <p className="text-gray-600">PDF preview is not available in this modal.</p>
                    <a
                      href={imageUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      Open PDF in new tab
                    </a>
                  </div>
                ) : (
                  <div className="text-center space-y-4">
                    <p className="text-gray-600">Preview not available for this file type.</p>
                    <a
                      href={imageUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      Download file
                    </a>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
