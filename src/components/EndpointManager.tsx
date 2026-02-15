'use client';

import { useState, useEffect } from 'react';
import LoadingSpinner from './LoadingSpinner';
import RequestViewer from './RequestViewer';

interface Endpoint {
  id: number;
  uuid: string;
  created_at: string;
  expires_at: string | null;
  hmac_secret: string | null;
  platform_type: string | null;
}

export default function EndpointManager() {
  const [endpoints, setEndpoints] = useState<Endpoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedEndpoint, setSelectedEndpoint] = useState<Endpoint | null>(null);
  const [editingValidation, setEditingValidation] = useState<Endpoint | null>(null);
  
  useEffect(() => {
    fetchEndpoints();
  }, []);
  
  const fetchEndpoints = async () => {
    try {
      const res = await fetch('/api/endpoints');
      if (!res.ok) throw new Error('Failed to fetch');
      const data = await res.json();
      setEndpoints(data);
    } catch (error) {
      console.error(error);
      alert('Failed to load endpoints');
    } finally {
      setLoading(false);
    }
  };
  
  const createEndpoint = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const ttl = formData.get('ttl') as string;
    const secret = formData.get('secret') as string;
    const platform = formData.get('platform') as string;
    
    try {
      const res = await fetch('/api/endpoints', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ttlHours: ttl ? parseInt(ttl) : null,
          hmacSecret: secret || null,
          platformType: platform || null
        })
      });
      
      if (!res.ok) throw new Error('Failed to create');
      
      setShowCreateModal(false);
      fetchEndpoints();
    } catch (error) {
      alert('Failed to create endpoint');
    }
  };
  
  const deleteEndpoint = async (id: number) => {
    if (!confirm('Delete this endpoint and all its requests?')) return;
    
    try {
      const res = await fetch(`/api/endpoints/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete');
      fetchEndpoints();
    } catch (error) {
      alert('Failed to delete endpoint');
    }
  };
  
  const updateValidation = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editingValidation) return;
    
    const formData = new FormData(e.currentTarget);
    const secret = formData.get('secret') as string;
    const platform = formData.get('platform') as string;
    
    try {
      const res = await fetch(`/api/endpoints/${editingValidation.id}/validation`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          hmacSecret: secret,
          platformType: platform
        })
      });
      
      if (!res.ok) throw new Error('Failed to update');
      
      setEditingValidation(null);
      fetchEndpoints();
    } catch (error) {
      alert('Failed to update validation');
    }
  };
  
  if (loading) return <LoadingSpinner />;
  
  return (
    <div className="max-w-6xl mx-auto p-4">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">WebhookVault</h1>
          <p className="text-gray-600 mt-1">Secure webhook capture and replay</p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
        >
          New Endpoint
        </button>
      </div>
      
      <div className="grid gap-4">
        {endpoints.length === 0 && (
          <div className="text-center py-12 bg-white rounded-lg border border-dashed border-gray-300">
            <p className="text-gray-500">No endpoints yet. Create one to start capturing webhooks.</p>
          </div>
        )}
        
        {endpoints.map(endpoint => (
          <div key={endpoint.id} className="bg-white p-6 rounded-lg shadow border border-gray-200">
            <div className="flex flex-col md:flex-row justify-between items-start gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-2 flex-wrap">
                  <span className="font-mono text-sm bg-gray-100 px-2 py-1 rounded border">
                    {endpoint.uuid}
                  </span>
                  {endpoint.platform_type && (
                    <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded font-medium">
                      {endpoint.platform_type}
                    </span>
                  )}
                  {endpoint.hmac_secret && (
                    <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded font-medium">
                      HMAC Protected
                    </span>
                  )}
                </div>
                <div className="text-sm text-gray-600 mb-2 font-mono text-xs break-all">
                  {typeof window !== 'undefined' ? `${window.location.origin}/webhook/${endpoint.uuid}` : `/webhook/${endpoint.uuid}`}
                </div>
                <div className="text-xs text-gray-500">
                  Created: {new Date(endpoint.created_at).toLocaleString()}
                  {endpoint.expires_at && (
                    <span className="ml-4 text-orange-600 font-medium">
                      Expires: {new Date(endpoint.expires_at).toLocaleString()}
                    </span>
                  )}
                </div>
              </div>
              <div className="flex gap-2 flex-wrap">
                <button
                  onClick={() => setEditingValidation(endpoint)}
                  className="text-sm px-3 py-1 border border-gray-300 rounded hover:bg-gray-50"
                >
                  Configure HMAC
                </button>
                <button
                  onClick={() => setSelectedEndpoint(endpoint)}
                  className="text-sm px-3 py-1 bg-blue-50 text-blue-700 border border-blue-200 rounded hover:bg-blue-100"
                >
                  View Requests
                </button>
                <button
                  onClick={() => deleteEndpoint(endpoint.id)}
                  className="text-sm px-3 py-1 text-red-600 border border-red-200 rounded hover:bg-red-50"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
      
      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-bold mb-4">Create Endpoint</h2>
            <form onSubmit={createEndpoint} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">TTL (hours, optional)</label>
                <input name="ttl" type="number" min="1" max="168" placeholder="24" className="w-full border border-gray-300 rounded px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
                <p className="text-xs text-gray-500 mt-1">Leave empty for no expiration</p>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Platform</label>
                <select name="platform" className="w-full border border-gray-300 rounded px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent">
                  <option value="">None</option>
                  <option value="stripe">Stripe</option>
                  <option value="github">GitHub</option>
                  <option value="shopify">Shopify</option>
                  <option value="custom">Custom</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">HMAC Secret (optional)</label>
                <input name="secret" type="text" placeholder="whsec_..." className="w-full border border-gray-300 rounded px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
              </div>
              <div className="flex gap-2 justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
                >
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      
      {editingValidation && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full">
            <h2 className="text-xl font-bold mb-4">Configure HMAC Validation</h2>
            <form onSubmit={updateValidation} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Platform</label>
                <select name="platform" defaultValue={editingValidation.platform_type || ''} className="w-full border border-gray-300 rounded px-3 py-2">
                  <option value="">None</option>
                  <option value="stripe">Stripe</option>
                  <option value="github">GitHub</option>
                  <option value="shopify">Shopify</option>
                  <option value="custom">Custom</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Secret Key</label>
                <input name="secret" type="text" defaultValue={editingValidation.hmac_secret || ''} placeholder="Enter secret key" className="w-full border border-gray-300 rounded px-3 py-2" />
              </div>
              <div className="flex gap-2 justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setEditingValidation(null)}
                  className="px-4 py-2 text-gray-600 hover:text-gray-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
                >
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      
      {selectedEndpoint && (
        <RequestViewer 
          endpoint={selectedEndpoint} 
          onClose={() => setSelectedEndpoint(null)} 
        />
      )}
    </div>
  );
}