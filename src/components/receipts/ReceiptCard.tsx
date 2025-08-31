'use client'

import { useState } from 'react'
import { ReceiptResponse } from '@/lib/validations/receipt'
import { formatFileSize, formatDate, getFileTypeIcon } from '@/lib/utils'
import { ArrowTopRightOnSquareIcon, TrashIcon, EyeIcon, ChevronDownIcon, ChevronUpIcon } from '@heroicons/react/24/outline'
import ReceiptPreview from './ReceiptPreview'
import { getOptimizedImageUrl } from '@/lib/cloudinary-client'

interface ReceiptCardProps {
  receipt: ReceiptResponse
  onDelete: (receiptId: string) => Promise<void>
  isDeleting?: boolean
}

export default function ReceiptCard({ receipt, onDelete, isDeleting = false }: ReceiptCardProps) {
  const [showOcrText, setShowOcrText] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [showPreview, setShowPreview] = useState(false)

  const handleDelete = async () => {
    if (showDeleteConfirm) {
      await onDelete(receipt.id)
      setShowDeleteConfirm(false)
    } else {
      setShowDeleteConfirm(true)
    }
  }

  const cancelDelete = () => {
    setShowDeleteConfirm(false)
  }

  const handlePreview = () => {
    setShowPreview(true)
  }

  const fileIcon = getFileTypeIcon(receipt.mimeType)
  const isImage = receipt.mimeType.startsWith('image/')
  const thumbnailUrl = isImage && receipt.storagePath ? getOptimizedImageUrl(receipt.storagePath, {
    width: 40,
    height: 40,
    crop: 'fill',
    gravity: 'center'
  }) : null

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
      {/* Desktop table row */}
      <div className="hidden md:grid md:grid-cols-6 gap-4 items-center">
        {/* File name & type */}
        <div className="col-span-2 flex items-center space-x-3">
          <div className="flex-shrink-0">
            {thumbnailUrl ? (
              <img 
                src={thumbnailUrl} 
                alt={receipt.originalName}
                className="w-10 h-10 rounded border object-cover cursor-pointer hover:opacity-75 transition-opacity"
                onClick={handlePreview}
              />
            ) : (
              <div className="text-gray-400">
                {fileIcon}
              </div>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-gray-900 truncate">
              {receipt.originalName}
            </p>
            <p className="text-xs text-gray-500 truncate">
              {receipt.fileName}
            </p>
          </div>
        </div>
        
        {/* Upload date */}
        <div className="text-sm text-gray-900">
          {formatDate(receipt.uploadedAt)}
        </div>
        
        {/* Uploader */}
        <div className="text-sm text-gray-900">
          <div className="truncate" title={receipt.uploadedBy.email}>
            {receipt.uploadedBy.name}
          </div>
        </div>
        
        {/* File info */}
        <div className="text-sm text-gray-500">
          <div>{receipt.mimeType.split('/')[1].toUpperCase()}</div>
          <div>{formatFileSize(receipt.size)}</div>
        </div>
        
        {/* Actions */}
        <div className="flex justify-end space-x-2">
          <button
            onClick={handlePreview}
            className="inline-flex items-center px-2 py-1 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded hover:bg-blue-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <EyeIcon className="w-3 h-3 mr-1" />
            Preview
          </button>
          
          <button
            onClick={showDeleteConfirm ? cancelDelete : handleDelete}
            disabled={isDeleting}
            className={`inline-flex items-center px-2 py-1 text-xs font-medium rounded focus:outline-none focus:ring-2 focus:ring-red-500`}
          >
            {isDeleting ? (
              <>
                <div className="w-3 h-3 mr-1 border border-red-300 border-t-red-600 rounded-full animate-spin"></div>
                Deleting...
              </>
            ) : showDeleteConfirm ? (
              'Cancel'
            ) : (
              <>
                <TrashIcon className="w-3 h-3 mr-1" />
                Delete
              </>
            )}
          </button>
          
          {showDeleteConfirm && !isDeleting && (
            <button
              onClick={handleDelete}
              className="inline-flex items-center px-2 py-1 text-xs font-medium text-white bg-red-600 border border-red-600 rounded hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500"
            >
              Confirm Delete
            </button>
          )}
        </div>
      </div>

      {/* Receipt Preview Modal */}
      <ReceiptPreview
        receiptId={receipt.id}
        workspaceId={receipt.workspaceId}
        storagePath={receipt.storagePath}
        originalName={receipt.originalName}
        mimeType={receipt.mimeType}
        isOpen={showPreview}
        onClose={() => setShowPreview(false)}
      />
    </div>
  )
}
