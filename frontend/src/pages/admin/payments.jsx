import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../../components/ui/button';
import { Icon } from '@iconify/react';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export default function AdminPayments() {
    const [tickets, setTickets] = useState([]);
    const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
    const [loading, setLoading] = useState(true);
    const [updating, setUpdating] = useState(null);
    const navigate = useNavigate();

    const getToken = () => localStorage.getItem('adminToken');

    // Verify token on mount
    useEffect(() => {
        const verifyAuth = async () => {
            const token = getToken();
            if (!token) {
                navigate('/admin/login');
                return;
            }

            try {
                const res = await fetch(`${API_BASE}/api/admin/verify`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                const data = await res.json();
                if (!data.valid) {
                    localStorage.removeItem('adminToken');
                    navigate('/admin/login');
                }
            } catch {
                navigate('/admin/login');
            }
        };

        verifyAuth();
    }, [navigate]);

    // Fetch tickets
    const fetchTickets = async (page = 1) => {
        setLoading(true);
        const token = getToken();

        try {
            const res = await fetch(`${API_BASE}/api/admin/tickets?page=${page}&limit=10`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();

            if (data.error) {
                if (data.error === 'Unauthorized') {
                    localStorage.removeItem('adminToken');
                    navigate('/admin/login');
                }
                return;
            }

            setTickets(data.tickets || []);
            setPagination(data.pagination || { page: 1, limit: 10, total: 0, totalPages: 1 });
        } catch (err) {
            console.error('Failed to fetch tickets', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchTickets();
    }, []);

    // Update ticket status
    const updateStatus = async (code, newStatus) => {
        setUpdating(code);
        const token = getToken();

        try {
            const res = await fetch(`${API_BASE}/api/admin/tickets/${code}/status`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ status: newStatus })
            });
            const data = await res.json();

            if (data.ticket) {
                setTickets(prev => prev.map(t => t.code === code ? data.ticket : t));
            }
        } catch (err) {
            console.error('Failed to update status', err);
        } finally {
            setUpdating(null);
        }
    };

    // Logout
    const handleLogout = async () => {
        const token = getToken();
        try {
            await fetch(`${API_BASE}/api/admin/logout`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}` }
            });
        } catch { /* ignore logout errors */ }
        localStorage.removeItem('adminToken');
        navigate('/admin/login');
    };

    // Format date
    const formatDate = (dateStr) => {
        const date = new Date(dateStr);
        return date.toLocaleDateString('en-NG', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    return (
        <div className="min-h-screen bg-gray-50">
            {/* Header */}
            <header className="bg-white shadow-sm border-b">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
                    <div className="flex items-center gap-3">
                        <Icon icon="solar:ticket-bold-duotone" className="text-3xl text-pink-500" />
                        <h1 className="text-xl font-bold text-gray-800">Timeless Events Admin</h1>
                    </div>
                    <Button
                        onClick={handleLogout}
                        variant="outline"
                        className="flex items-center gap-2 border-gray-300 hover:bg-gray-100"
                    >
                        <Icon icon="solar:logout-2-bold-duotone" />
                        Logout
                    </Button>
                </div>
            </header>

            {/* Main Content */}
            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
                    <div className="px-6 py-4 border-b bg-gray-50">
                        <h2 className="text-lg font-semibold text-gray-800">Payment Management</h2>
                        <p className="text-sm text-gray-500">
                            Total tickets: {pagination.total} | Page {pagination.page} of {pagination.totalPages}
                        </p>
                    </div>

                    {loading ? (
                        <div className="flex items-center justify-center py-20">
                            <Icon icon="svg-spinners:ring-resize" className="text-4xl text-pink-500" />
                        </div>
                    ) : tickets.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-20 text-gray-400">
                            <Icon icon="solar:ticket-sale-broken" className="text-6xl mb-4" />
                            <p>No tickets found</p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead className="bg-gray-50 border-b">
                                    <tr>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Code</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Nickname</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Bank</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Sender Name</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-200">
                                    {tickets.map((ticket) => (
                                        <tr key={ticket.code} className="hover:bg-gray-50 transition-colors">
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <span className="font-mono text-sm bg-gray-100 px-2 py-1 rounded">
                                                    {ticket.code}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                                {ticket.nickname || '-'}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                                                {ticket.bankName || '-'}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                                                {ticket.senderName || '-'}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                                    ticket.status === 'received'
                                                        ? 'bg-green-100 text-green-800'
                                                        : 'bg-yellow-100 text-yellow-800'
                                                }`}>
                                                    <Icon
                                                        icon={ticket.status === 'received' ? 'solar:check-circle-bold' : 'solar:clock-circle-bold'}
                                                        className="mr-1"
                                                    />
                                                    {ticket.status === 'received' ? 'Received' : 'Pending'}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                                {formatDate(ticket.createdAt)}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                {ticket.status === 'pending' ? (
                                                    <Button
                                                        onClick={() => updateStatus(ticket.code, 'received')}
                                                        disabled={updating === ticket.code}
                                                        size="sm"
                                                        className="bg-green-500 hover:bg-green-600 text-white text-xs"
                                                    >
                                                        {updating === ticket.code ? (
                                                            <Icon icon="svg-spinners:ring-resize" className="mr-1" />
                                                        ) : (
                                                            <Icon icon="solar:check-circle-bold" className="mr-1" />
                                                        )}
                                                        Mark Received
                                                    </Button>
                                                ) : (
                                                    <Button
                                                        onClick={() => updateStatus(ticket.code, 'pending')}
                                                        disabled={updating === ticket.code}
                                                        size="sm"
                                                        variant="outline"
                                                        className="border-gray-300 text-gray-600 text-xs"
                                                    >
                                                        {updating === ticket.code ? (
                                                            <Icon icon="svg-spinners:ring-resize" className="mr-1" />
                                                        ) : (
                                                            <Icon icon="solar:undo-left-bold" className="mr-1" />
                                                        )}
                                                        Mark Pending
                                                    </Button>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}

                    {/* Pagination */}
                    {pagination.totalPages > 1 && (
                        <div className="px-6 py-4 border-t bg-gray-50 flex items-center justify-between">
                            <p className="text-sm text-gray-600">
                                Showing {((pagination.page - 1) * pagination.limit) + 1} to {Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total}
                            </p>
                            <div className="flex gap-2">
                                <Button
                                    onClick={() => fetchTickets(pagination.page - 1)}
                                    disabled={pagination.page <= 1 || loading}
                                    variant="outline"
                                    size="sm"
                                    className="border-gray-300"
                                >
                                    <Icon icon="solar:arrow-left-bold" className="mr-1" />
                                    Previous
                                </Button>
                                <Button
                                    onClick={() => fetchTickets(pagination.page + 1)}
                                    disabled={pagination.page >= pagination.totalPages || loading}
                                    variant="outline"
                                    size="sm"
                                    className="border-gray-300"
                                >
                                    Next
                                    <Icon icon="solar:arrow-right-bold" className="ml-1" />
                                </Button>
                            </div>
                        </div>
                    )}
                </div>
            </main>
        </div>
    );
}
