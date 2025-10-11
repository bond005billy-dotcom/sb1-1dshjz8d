import { useState, useEffect } from 'react';
import { supabase, type User } from '../lib/supabase';
import { DollarSign, Save, RefreshCw, Users, Zap } from 'lucide-react';

export default function AdminPanel() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [saving, setSaving] = useState(false);
  const [isRealtime, setIsRealtime] = useState(false);

  useEffect(() => {
    fetchUsers();

    const channel = supabase
      .channel('users-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'users'
        },
        (payload) => {
          setIsRealtime(true);
          setTimeout(() => setIsRealtime(false), 1000);

          if (payload.eventType === 'INSERT') {
            setUsers((current) => {
              const newUser = payload.new as User;
              return [...current, newUser].sort((a, b) => a.name.localeCompare(b.name));
            });
          } else if (payload.eventType === 'UPDATE') {
            setUsers((current) =>
              current.map((user) =>
                user.id === payload.new.id ? (payload.new as User) : user
              )
            );
          } else if (payload.eventType === 'DELETE') {
            setUsers((current) => current.filter((user) => user.id !== payload.old.id));
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const fetchUsers = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .order('name');

    if (error) {
      console.error('Error fetching users:', error);
    } else {
      setUsers(data || []);
    }
    setLoading(false);
  };

  const handleEdit = (user: User) => {
    setEditingId(user.id);
    setEditValue(user.balance.toString());
  };

  const handleCancel = () => {
    setEditingId(null);
    setEditValue('');
  };

  const handleSave = async (userId: string) => {
    const newBalance = parseFloat(editValue);

    if (isNaN(newBalance)) {
      alert('Please enter a valid number');
      return;
    }

    setSaving(true);
    const { error } = await supabase
      .from('users')
      .update({ balance: newBalance })
      .eq('id', userId);

    if (error) {
      console.error('Error updating balance:', error);
      alert('Failed to update balance');
    } else {
      setEditingId(null);
      setEditValue('');
    }
    setSaving(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
        <div className="flex items-center gap-3 text-slate-600">
          <RefreshCw className="w-6 h-6 animate-spin" />
          <span className="text-lg font-medium">Loading users...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto">
        <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
          <div className="bg-gradient-to-r from-slate-800 to-slate-700 px-8 py-6">
            <div className="flex items-center gap-3">
              <div className="bg-white/10 p-3 rounded-lg backdrop-blur-sm">
                <Users className="w-8 h-8 text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-white">Admin Panel</h1>
                <p className="text-slate-300 mt-1">Manage user balances</p>
              </div>
            </div>
          </div>

          <div className="p-8">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-4">
                <p className="text-slate-600">
                  Total Users: <span className="font-semibold text-slate-900">{users.length}</span>
                </p>
                <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full transition-all ${
                  isRealtime
                    ? 'bg-green-100 text-green-700'
                    : 'bg-slate-100 text-slate-600'
                }`}>
                  <Zap className={`w-4 h-4 ${isRealtime ? 'animate-pulse' : ''}`} />
                  <span className="text-sm font-medium">Real-time</span>
                </div>
              </div>
              <button
                onClick={fetchUsers}
                className="flex items-center gap-2 px-4 py-2 text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors"
              >
                <RefreshCw className="w-4 h-4" />
                Refresh
              </button>
            </div>

            <div className="overflow-hidden border border-slate-200 rounded-xl">
              <table className="w-full">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200">
                    <th className="px-6 py-4 text-left text-sm font-semibold text-slate-700">Name</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-slate-700">Email</th>
                    <th className="px-6 py-4 text-right text-sm font-semibold text-slate-700">Balance</th>
                    <th className="px-6 py-4 text-center text-sm font-semibold text-slate-700">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users.map((user) => (
                    <tr key={user.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="font-medium text-slate-900">{user.name}</div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-slate-600">{user.email}</div>
                      </td>
                      <td className="px-6 py-4 text-right">
                        {editingId === user.id ? (
                          <div className="flex items-center justify-end gap-2">
                            <DollarSign className="w-4 h-4 text-slate-400" />
                            <input
                              type="number"
                              step="0.01"
                              value={editValue}
                              onChange={(e) => setEditValue(e.target.value)}
                              className="w-32 px-3 py-1.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-400 focus:border-transparent outline-none text-right"
                              autoFocus
                            />
                          </div>
                        ) : (
                          <div className="flex items-center justify-end gap-2">
                            <DollarSign className="w-4 h-4 text-slate-400" />
                            <span className="font-semibold text-slate-900">
                              {user.balance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </span>
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-center gap-2">
                          {editingId === user.id ? (
                            <>
                              <button
                                onClick={() => handleSave(user.id)}
                                disabled={saving}
                                className="flex items-center gap-1.5 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                              >
                                <Save className="w-4 h-4" />
                                Save
                              </button>
                              <button
                                onClick={handleCancel}
                                disabled={saving}
                                className="px-4 py-2 bg-slate-200 text-slate-700 rounded-lg hover:bg-slate-300 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                              >
                                Cancel
                              </button>
                            </>
                          ) : (
                            <button
                              onClick={() => handleEdit(user)}
                              className="px-4 py-2 bg-slate-700 text-white rounded-lg hover:bg-slate-800 transition-colors"
                            >
                              Edit Balance
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {users.length === 0 && (
              <div className="text-center py-12">
                <Users className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-500 text-lg">No users found</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
