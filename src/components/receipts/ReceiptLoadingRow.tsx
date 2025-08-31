'use client'

export default function ReceiptLoadingRow() {
  return (
    <div className="bg-white border border-gray-200 rounded-lg p-4 animate-pulse">
      {/* Desktop table row */}
      <div className="hidden md:grid md:grid-cols-6 gap-4 items-center">
        {/* File name */}
        <div className="col-span-2">
          <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
          <div className="h-3 bg-gray-200 rounded w-1/2"></div>
        </div>
        
        {/* Upload date */}
        <div>
          <div className="h-4 bg-gray-200 rounded w-full"></div>
        </div>
        
        {/* Uploader */}
        <div>
          <div className="h-4 bg-gray-200 rounded w-full"></div>
        </div>
        
        {/* File info */}
        <div>
          <div className="h-4 bg-gray-200 rounded w-3/4 mb-1"></div>
          <div className="h-3 bg-gray-200 rounded w-1/2"></div>
        </div>
        
        {/* Actions */}
        <div className="flex justify-end space-x-2">
          <div className="h-8 w-16 bg-gray-200 rounded"></div>
          <div className="h-8 w-16 bg-gray-200 rounded"></div>
        </div>
      </div>

      {/* Mobile card layout */}
      <div className="md:hidden space-y-3">
        <div className="flex justify-between items-start">
          <div className="flex-1">
            <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
            <div className="h-3 bg-gray-200 rounded w-1/2"></div>
          </div>
          <div className="flex space-x-2 ml-4">
            <div className="h-8 w-16 bg-gray-200 rounded"></div>
            <div className="h-8 w-16 bg-gray-200 rounded"></div>
          </div>
        </div>
        
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <div className="h-3 bg-gray-200 rounded w-1/3 mb-1"></div>
            <div className="h-4 bg-gray-200 rounded w-full"></div>
          </div>
          <div>
            <div className="h-3 bg-gray-200 rounded w-1/3 mb-1"></div>
            <div className="h-4 bg-gray-200 rounded w-2/3"></div>
          </div>
        </div>
      </div>
    </div>
  )
}

export function ReceiptListSkeleton({ count = 5 }: { count?: number }) {
  return (
    <div className="space-y-4">
      {Array.from({ length: count }).map((_, index) => (
        <ReceiptLoadingRow key={index} />
      ))}
    </div>
  )
}
