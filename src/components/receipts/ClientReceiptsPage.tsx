'use client'

import { useState } from 'react'
import { useWorkspace } from '@/hooks/useWorkspaceData'
import ReceiptList from './ReceiptList'
import ReceiptUploadForm from './ReceiptUploadForm'

interface ClientReceiptsPageProps {
  workspaceId: string
}

export default function ClientReceiptsPage({ workspaceId }: ClientReceiptsPageProps) {
  const [refreshKey, setRefreshKey] = useState(0)
  const { workspace } = useWorkspace(workspaceId)

  const handleUploadSuccess = () => {
    // Trigger a refresh of the receipt list
    setRefreshKey(prev => prev + 1)
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="bg-white px-6 py-4 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Receipts</h1>
            <p className="mt-1 text-sm text-gray-500">
              View all receipts that have been uploaded to this workspace
            </p>
          </div>
          <ReceiptUploadForm 
            workspaceId={workspaceId} 
            onUploadSuccess={handleUploadSuccess}
          />
        </div>
      </div>

      {/* Receipt List */}
      <div className="px-6 pb-6">
        <ReceiptList 
          key={refreshKey}
          workspaceId={workspaceId}
          workspaceName={workspace?.name || 'Workspace'}
        />
      </div>
    </div>
  )
}
