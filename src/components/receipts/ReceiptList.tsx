'use client'

import { useState } from 'react'
import toast from 'react-hot-toast'
import { useReceipts, deleteReceipt } from '@/hooks/useReceipts'
import { useReceiptsFilter } from '@/hooks/useReceiptsFilter'
import ReceiptCard from './ReceiptCard'
import ReceiptFilters from './ReceiptFilters'
import { ReceiptListSkeleton } from './ReceiptLoadingRow'
import { MagnifyingGlassIcon, DocumentIcon } from '@heroicons/react/24/outline'

interface ReceiptListProps {
  workspaceId: string
  workspaceName?: string
}

export default function ReceiptList({ workspaceId, workspaceName = 'Workspace' }: ReceiptListProps) {
  const [deletingReceiptId, setDeletingReceiptId] = useState<string | null>(null)
  const { receipts, pagination, isLoading, error, mutate } = useReceipts({ workspaceId })
  
  // Use filter hook for search, filter, and sort functionality
  const {
    filters,
    setFilters,
    filteredReceipts,
    totalReceipts,
    originalCount
  } = useReceiptsFilter(receipts)

  const handleDeleteReceipt = async (receiptId: string) => {
    try {
      setDeletingReceiptId(receiptId)
      
      // Optimistic update: remove receipt from local state immediately
      const currentData = { receipts, pagination }
      const optimisticReceipts = receipts.filter(r => r.id !== receiptId)
      const optimisticPagination = {
        ...pagination,
        total: pagination.total - 1
      }
      
      // Update SWR cache optimistically
      await mutate(
        { receipts: optimisticReceipts, pagination: optimisticPagination },
        false // Don't revalidate immediately
      )
      
      // Perform actual delete
      await deleteReceipt(receiptId)
      
      // Revalidate to ensure data consistency
      await mutate()
      
      toast.success('Receipt deleted successfully')
    } catch (error: any) {
      console.error('Delete receipt error:', error)
      toast.error(error.message || 'Failed to delete receipt')
      
      // Revert optimistic update on error
      await mutate()
    } finally {
      setDeletingReceiptId(null)
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="bg-white p-6 rounded-lg shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Receipts</h2>
          </div>
          <ReceiptListSkeleton count={5} />
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="bg-white p-6 rounded-lg shadow-sm">
        <div className="text-center py-8">
          <div className="text-red-500 text-sm">
            {error.status === 401 
              ? 'You need to log in to view receipts' 
              : 'Failed to load receipts'}
          </div>
          <button
            onClick={() => mutate()}
            className="mt-2 text-blue-600 hover:text-blue-800 text-sm font-medium"
          >
            Try again
          </button>
        </div>
      </div>
    )
  }

  if (!receipts || receipts.length === 0) {
    return (
      <div className="bg-white p-6 rounded-lg shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900">Receipts</h2>
        </div>
        
        <div className="text-center py-12">
          <DocumentIcon className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-4 text-sm font-medium text-gray-900">No receipts found</h3>
          <p className="mt-2 text-sm text-gray-500">
            Receipts will appear here when you upload files from the Expenses tab.
          </p>
          <div className="mt-4">
            <a
              href={`/workspaces/${workspaceId}/expenses`}
              className="inline-flex items-center px-4 py-2 text-sm font-medium text-blue-600 bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              Go to Expenses
            </a>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow-sm">
        {/* Filters Section */}
        <ReceiptFilters
          filters={filters}
          onFiltersChange={setFilters}
          totalReceipts={totalReceipts}
          filteredReceipts={filteredReceipts}
          workspaceName={workspaceName}
        />

        {/* Content Section */}
        <div className="p-6">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-lg font-semibold text-gray-900">Receipts</h2>
              <p className="text-sm text-gray-500">
                {originalCount > totalReceipts ? (
                  <>
                    Showing {totalReceipts} of {originalCount} receipts
                  </>
                ) : (
                  <>
                    {totalReceipts} receipt{totalReceipts !== 1 ? 's' : ''} uploaded
                  </>
                )}
              </p>
            </div>
            
            <button
              onClick={() => mutate()}
              className="inline-flex items-center px-3 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <MagnifyingGlassIcon className="w-4 h-4 mr-2" />
              Refresh
            </button>
          </div>

          {/* Show empty state if no filtered results */}
          {filteredReceipts.length === 0 && totalReceipts === 0 && originalCount > 0 && (
            <div className="text-center py-12">
              <DocumentIcon className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-4 text-sm font-medium text-gray-900">No receipts match your filters</h3>
              <p className="mt-2 text-sm text-gray-500">
                Try adjusting your search terms or filters to find what you're looking for.
              </p>
            </div>
          )}

          {/* Desktop Table Header */}
          {filteredReceipts.length > 0 && (
            <div className="hidden md:grid md:grid-cols-6 gap-4 pb-3 border-b border-gray-200 text-xs font-medium text-gray-500 uppercase tracking-wide">
              <div className="col-span-2">File</div>
              <div>Uploaded</div>
              <div>Uploader</div>
              <div>Type & Size</div>
              <div className="text-right">Actions</div>
            </div>
          )}

          {/* Receipt List */}
          <div className="space-y-4 mt-4">
            {filteredReceipts.map((receipt) => (
              <ReceiptCard
                key={receipt.id}
                receipt={receipt}
                onDelete={handleDeleteReceipt}
                isDeleting={deletingReceiptId === receipt.id}
              />
            ))}
          </div>

          {/* Load More / Pagination Info */}
          {pagination.hasMore && filteredReceipts.length > 0 && (
            <div className="mt-6 text-center">
              <p className="text-sm text-gray-500">
                Showing {filteredReceipts.length} filtered results from {originalCount} total receipts
              </p>
              <p className="text-xs text-gray-400 mt-1">
                Pagination coming soon
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
