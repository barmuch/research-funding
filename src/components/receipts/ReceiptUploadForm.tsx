'use client'

import { useState } from 'react'
import { toast } from 'react-hot-toast'
import { PlusIcon, XMarkIcon } from '@heroicons/react/24/outline'
import FileUpload from './FileUpload'

interface ReceiptUploadFormProps {
  workspaceId: string
  onUploadSuccess?: () => void
}

export default function ReceiptUploadForm({ workspaceId, onUploadSuccess }: ReceiptUploadFormProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [uploadedFile, setUploadedFile] = useState<{
    storagePath: string
    fileName: string
    originalName: string
    mimeType: string
    size: number
    downloadURL?: string
  } | null>(null)

  const handleFileUploadSuccess = (fileData: any) => {
    setUploadedFile(fileData)
    // File is already saved to DB by the new upload process
    toast.success('Receipt uploaded and saved successfully!')
    handleClose()
    onUploadSuccess?.()
  }

  const handleClose = () => {
    setIsOpen(false)
    setUploadedFile(null)
    setIsProcessing(false)
  }

  const handleFileUploadError = (error: string) => {
    toast.error(error)
  }

  return (
    <>
      {/* Trigger Button */}
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
      >
        <PlusIcon className="w-4 h-4 mr-2" />
        Upload Receipt
      </button>

      {/* Modal */}
      {isOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex min-h-screen items-center justify-center p-4">
            {/* Backdrop */}
            <div 
              className="fixed inset-0 bg-black bg-opacity-50 transition-opacity"
              onClick={handleClose}
            />
            
            {/* Modal Content */}
            <div className="relative bg-white rounded-lg shadow-xl max-w-md w-full">
              {/* Header */}
              <div className="flex items-center justify-between p-6 border-b">
                <h3 className="text-lg font-medium text-gray-900">
                  Upload Receipt
                </h3>
                <button
                  onClick={handleClose}
                  disabled={isProcessing}
                  className="text-gray-400 hover:text-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500 rounded-lg p-1 disabled:opacity-50"
                >
                  <XMarkIcon className="w-6 h-6" />
                </button>
              </div>
              
              {/* Body */}
              <div className="p-6">
                {!uploadedFile ? (
                  <div className="space-y-4">
                    <p className="text-sm text-gray-600">
                      Upload a receipt image or PDF to add it to your workspace.
                    </p>
                    
                                        <FileUpload
                      workspaceId={workspaceId}
                      onUploadSuccess={handleFileUploadSuccess}
                      onUploadError={handleFileUploadError}
                      accept="image/*,application/pdf"
                      maxSize={10 * 1024 * 1024} // 10MB
                    />
                  </div>
                ) : (
                  <div className="space-y-4">
                    {isProcessing ? (
                      <div className="text-center">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
                        <p className="mt-2 text-sm text-gray-600">Processing receipt...</p>
                      </div>
                    ) : (
                      <div className="text-center">
                        <div className="text-green-600 text-4xl mb-2">✓</div>
                        <p className="text-sm text-gray-600">
                          Receipt uploaded successfully!
                        </p>
                        <p className="text-xs text-gray-500 mt-1">
                          {uploadedFile.originalName}
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
              
              {/* Footer */}
              {!isProcessing && uploadedFile && (
                <div className="px-6 py-3 bg-gray-50 border-t rounded-b-lg">
                  <button
                    onClick={handleClose}
                    className="w-full px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    Done
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
