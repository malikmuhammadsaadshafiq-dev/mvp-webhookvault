'use client';

import { useState, useEffect } from 'react';
import LoadingSpinner from './LoadingSpinner';

interface Request {
  id: number;
  timestamp: string;
  method: string;
  validation_status: string;
  ip_address: string;
  content_type: string;
  body_preview: string;
}

interface RequestDetail {
  id: number;
  headers: Record<string, string>;
  body: string;
  query_params: Record<string, string>;
  validation_error?: string;
  checksum: string;
}

export default function RequestViewer({ endpoint, onClose }: { endpoint: any; onClose: () => void }) {
  const [requests, setRequests] = useState<Request[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRequest, setSelectedRequest] = useState<Request | null>(null);
  const [detailData, setDetailData] = useState<RequestDetail | null>(null);
  const [filter, setFilter] = useState('all');
  const [showReplayModal, setShowReplayModal] = useState(false);
  const [replayTarget, setReplayTarget] = useState('');
  const [replayLoading, setReplayLoading] = useState(false);
  const [replayResult, setReplayResult] = useState<any>(null);
  
  useEffect(() => {
    fetchRequests();
  }, [endpoint.id, filter]);
  
  const fetchRequests = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/endpoints/${endpoint.id}/requests?status=${filter}`);
      if (!res.ok) throw new Error('Failed to fetch');
      const data = await res.json();
      setRequests(data.requests);
    } catch (error) {
      console.error(error);
      alert('Failed to load requests');
    } finally {
      setLoading(false);
    }
  };
  
  const viewDetail = async (req: Request) => {
    setSelectedRequest(req);
    try {
      const res = await fetch(`/api/endpoints/${endpoint.id}/requests/${req.id}`);
      if (!res.ok) throw new Error('Failed to fetch detail');
      const data = await res.json();
      setDetailData(data);
    } catch (error) {
      alert('Failed to load request details');
    }
  };
  
  const replayRequest = async () => {
    if (!selectedRequest || !replayTarget) return;
    
    setReplayLoading(true);
    try {
      const res = await fetch('/api/replay', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requestId: selectedRequest.id,
          targetUrl: replayTarget,
          headerOverrides: {}
        })
      });
      
      const data = await res.json();
      setReplayResult(data);
      
      if (!res.ok) {
        alert(`Replay failed: ${data.error}`);
      }
    } catch (error) {
      alert('Replay failed: Network error');
    } finally {
      setReplayLoading(false);
    }
  };
  
  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
  };
  
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg w-full max-w-5xl max-h-[90vh] overflow-hidden flex flex-col">
        <div className="p-4 border-b flex justify-between items-center bg-gray-50">
          <div>
            <h2 className="text-xl font-bold">Requests</h2>
            <p className="text-sm text-gray-600 font-mono">{endpoint.uuid}</p>
          </div>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700 text-2xl">×</button>
        </div>
        
        <div className="p-4 border-b bg-white flex gap-4 items-center">
          <label className="text-sm font-medium">Filter:</label>
          <select 
            value={filter} 
            onChange={(e) => setFilter(e.target.value)}
            className="border border-gray-300 rounded px-3 py-1 text-sm"
          >
            <option value="all">All</option>
            <option value="valid">Valid</option>
            <option value="invalid">Invalid</option>
            <option value="none">No Validation</option>
          </select>
          <button 
            onClick={fetchRequests}
            className="text-sm text-blue-600 hover:text-blue-800"
          >
            Refresh
          </button>
        </div>
        
        <div className="flex-1 overflow-auto p-0 flex flex-col md:flex-row">
          <div className="w-full md:w-1/3 border-r border-gray-200 overflow-auto max-h-[60vh] md:max-h-full">
            {loading ? (
              <LoadingSpinner />
            ) : requests.length === 0 ? (
              <p className="text-gray-500 text-center py-8">No requests captured yet</p>
            ) : (
              <div className="divide-y divide-gray-200">
                {requests.map(req => (
                  <div 
                    key={req.id} 
                    onClick={() => viewDetail(req)}
                    className={`p-3 cursor-pointer hover:bg-gray-50 transition-colors ${selectedRequest?.id === req.id ? 'bg-blue-50 border-l-4 border-blue-500' : ''}`}
                  >
                    <div className="flex justify-between items-start mb-1">
                      <span className="font-mono text-xs bg-gray-100 px-2 py-1 rounded">
                        {req.method}
                      </span>
                      <span className={`text-xs px-2 py-1 rounded ${
                        req.validation_status === 'valid' ? 'bg-green-100 text-green-800' :
                        req.validation_status === 'invalid' ? 'bg-red-100 text-red-800' :
                        'bg-gray-100 text-gray-800'
                      }`}>
                        {req.validation_status}
                      </span>
                    </div>
                    <div className="text-xs text-gray-500">
                      {new Date(req.timestamp).toLocaleString()}
                    </div>
                    <div className="text-xs text-gray-400 mt-1 truncate">
                      {req.content_type}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          
          <div className="w-full md:w-2/3 p-4 overflow-auto bg-gray-50">
            {!selectedRequest && (
              <div className="text-center text-gray-400 py-12">
                Select a request to view details
              </div>
            )}
            
            {selectedRequest && detailData && (
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <h3 className="font-bold text-lg">Request Details</h3>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setShowReplayModal(true)}
                      className="bg-green-600 text-white px-3 py-1 rounded text-sm hover:bg-green-700"
                    >
                      Replay
                    </button>
                  </div>
                </div>
                
                <div className="bg-white rounded border border-gray-200 overflow-hidden">
                  <div className="bg-gray-100 px-3 py-2 border-b border-gray-200 font-medium text-sm">
                    Headers
                  </div>
                  <div className="p-3 overflow-auto max-h-48">
                    <pre className="text-xs font-mono whitespace-pre-wrap break-all">
                      {JSON.stringify(detailData.headers, null, 2)}
                    </pre>
                  </div>
                </div>
                
                <div className="bg-white rounded border border-gray-200 overflow-hidden">
                  <div className="bg-gray-100 px-3 py-2 border-b border-gray-200 font-medium text-sm flex justify-between items-center">
                    <span>Body</span>
                    <button 
                      onClick={() => copyToClipboard(detailData.body)}
                      className="text-xs text-blue-600 hover:text-blue-800"
                    >
                      Copy
                    </button>
                  </div>
                  <div className="p-3 overflow-auto max-h-64">
                    <pre className="text-xs font-mono whitespace-pre-wrap break-all">
                      {detailData.body}
                    </pre>
                  </div>
                </div>
                
                {detailData.validation_error && (
                  <div className="bg-red-50 border border-red-200 rounded p-3 text-red-800 text-sm">
                    <strong>Validation Error:</strong> {detailData.validation_error}
                  </div>
                )}
                
                <div className="text-xs text-gray-500 grid grid-cols-2 gap-2">
                  <div>IP: {detailData.query_params?.ip || 'unknown'}</div>
                  <div>Checksum: {detailData.checksum?.substring(0, 16)}...</div>
                </div>
              </div>
            )}
          </div>
        </div>
        
        {showReplayModal && selectedRequest && (
          <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 max-w-lg w-full m-4">
              <h3 className="font-bold text-lg mb-4">Replay Request</h3>
              
              {!replayResult ? (
                <>
                  <div className="mb-4">
                    <label className="block text-sm font-medium mb-1">Target URL</label>
                    <input
                      type="url"
                      value={replayTarget}
                      onChange={(e) => setReplayTarget(e.target.value)}
                      placeholder="http://localhost:3000/webhook"
                      className="w-full border border-gray-300 rounded px-3 py-2"
                    />
                    <p className="text-xs text-gray-500 mt-1">Enter your local development server URL</p>
                  </div>
                  
                  <div className="flex gap-2 justify-end">
                    <button
                      onClick={() => setShowReplayModal(false)}
                      className="px-4 py-2 text-gray-600 hover:text-gray-800"
                      disabled={replayLoading}
                    >
                      Cancel
                    </button>
                    <button
                      onClick={replayRequest}
                      disabled={replayLoading || !replayTarget}
                      className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {replayLoading ? 'Sending...' : 'Send Request'}
                    </button>
                  </div>
                </>
              ) : (
                <div className="space-y-3">
                  <div className={`p-3 rounded ${replayResult.success ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'}`}>
                    <div className="font-medium">
                      Status: {replayResult.status} {replayResult.statusText}
                    </div>
                  </div>
                  
                  {replayResult.body && (
                    <div className="bg-gray-50 rounded border border-gray-200 p-3 max-h-48 overflow-auto">
                      <div className="text-xs font-medium mb-1">Response Body:</div>
                      <pre className="text-xs font-mono whitespace-pre-wrap">
                        {replayResult.body}
                      </pre>
                    </div>
                  )}
                  
                  <div className="flex justify-end">
                    <button
                      onClick={() => {
                        setShowReplayModal(false);
                        setReplayResult(null);
                        setReplayTarget('');
                      }}
                      className="px-4 py-2 bg-gray-200 text-gray-800 rounded hover:bg-gray-300"
                    >
                      Close
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}