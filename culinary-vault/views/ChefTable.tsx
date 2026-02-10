
import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { Connection, Profile } from '../types';

interface ChefTableProps {
  user: any;
  refreshData: () => void;
}

const ChefTable: React.FC<ChefTableProps> = ({ user, refreshData }) => {
  const [inviteEmail, setInviteEmail] = useState('');
  const [isInviting, setIsInviting] = useState(false);
  const [pendingRequests, setPendingRequests] = useState<any[]>([]);
  const [friends, setFriends] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const fetchConnections = async () => {
    if (!user?.id) return;
    setLoading(true);
    try {
      const { data: allConns, error: connError } = await supabase
        .from('connections')
        .select('*')
        .or(`requester_id.eq.${user.id},receiver_id.eq.${user.id}`);

      if (connError) throw connError;

      const accepted = (allConns || []).filter(c => c.status === 'accepted');
      const incomingPending = (allConns || []).filter(c => c.status === 'pending' && c.receiver_id === user.id);

      const friendIds = accepted.map(c => c.requester_id === user.id ? c.receiver_id : c.requester_id);
      const requesterIds = incomingPending.map(c => c.requester_id);

      const allNeededIds = Array.from(new Set([...friendIds, ...requesterIds]));
      
      if (allNeededIds.length > 0) {
        const { data: profiles, error: profError } = await supabase
          .from('profiles').select('*').in('id', allNeededIds);

        if (profError) throw profError;

        const profileMap = new Map(profiles?.map(p => [p.id, p]));

        setFriends(friendIds.map(id => profileMap.get(id)).filter(Boolean) as Profile[]);
        setPendingRequests(incomingPending.map(conn => ({
          ...conn,
          profiles: profileMap.get(conn.requester_id)
        })));
      } else {
        setFriends([]);
        setPendingRequests([]);
      }
    } catch (err) {
      console.error("Error fetching connections:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchConnections();
  }, [user?.id]);

  const handleSendInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.id) return;
    const email = inviteEmail.trim().toLowerCase();
    if (email === user.email.toLowerCase()) return;

    setIsInviting(true);
    setMessage(null);
    try {
      const { data: profile } = await supabase.from('profiles').select('*').eq('email', email).single();
      if (!profile) throw new Error("Chef not found in archives.");
      
      const { error } = await supabase.from('connections').insert({ 
        requester_id: user.id, 
        receiver_id: profile.id, 
        status: 'pending' 
      });
      
      if (error) throw error;
      
      setMessage({ text: "Invitation dispatched successfully!", type: 'success' });
      setInviteEmail('');
      fetchConnections();
    } catch (err: any) {
      setMessage({ text: err.message || "Failed to send invite.", type: 'error' });
    } finally {
      setIsInviting(false);
    }
  };

  const handleUpdateStatus = async (connectionId: string, status: 'accepted' | 'ignored') => {
    try {
      if (status === 'ignored') {
        await supabase.from('connections').delete().eq('id', connectionId);
      } else {
        await supabase.from('connections').update({ status }).eq('id', connectionId);
      }
      fetchConnections();
      refreshData();
    } catch (err) {
      console.error("Failed to update status:", err);
    }
  };

  return (
    <div className="max-w-4xl mx-auto py-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="mb-12">
        <h1 className="text-4xl font-serif font-bold text-slate-900 mb-2">The Chef's Table</h1>
        <p className="text-slate-500 font-medium">Manage your private culinary inner circle.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-12">
        <div className="md:col-span-7 space-y-12">
          <section className="bg-white rounded-[2.5rem] p-10 border border-slate-200 shadow-sm relative overflow-hidden">
            <h2 className="text-xl font-serif font-bold text-slate-900 mb-6">Invite to Your Table</h2>
            <form onSubmit={handleSendInvite} className="flex gap-2">
              <input 
                type="email" 
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="chef.friend@email.com"
                className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
              <button disabled={isInviting || !inviteEmail} className="bg-slate-900 text-white px-6 rounded-xl font-bold text-xs hover:bg-emerald-600 transition-all disabled:opacity-50">
                {isInviting ? '...' : 'Invite'}
              </button>
            </form>
            {message && <p className={`mt-3 text-[10px] font-bold uppercase tracking-widest ${message.type === 'success' ? 'text-emerald-600' : 'text-red-500'}`}>{message.text}</p>}
          </section>

          <section>
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-6 flex items-center gap-2">
              <span className="w-4 h-px bg-slate-200"></span>
              Inner Circle ({friends.length})
            </h3>
            {loading ? (
              <div className="space-y-4 animate-pulse">
                {[1, 2].map(i => <div key={i} className="h-20 bg-slate-50 rounded-3xl w-full"></div>)}
              </div>
            ) : friends.length > 0 ? (
              <div className="space-y-4">
                {friends.map(friend => (
                  <div key={friend.id} className="bg-white border border-slate-200 p-6 rounded-3xl flex items-center justify-between group hover:border-emerald-200 transition-all">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-slate-100 bg-slate-50 flex items-center justify-center font-bold text-emerald-700">
                        {friend.avatar_url ? <img src={friend.avatar_url} className="w-full h-full object-cover" /> : friend.full_name[0]}
                      </div>
                      <div>
                        <p className="font-bold text-slate-900">{friend.full_name}</p>
                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-tighter">Connected Chef</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-12 text-center bg-slate-50/50 rounded-[2.5rem] border border-dashed border-slate-200">
                <p className="text-slate-400 text-sm italic">Your inner circle is currently empty.</p>
              </div>
            )}
          </section>
        </div>
        
        <div className="md:col-span-5">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-6">Pending Requests</h3>
          {pendingRequests.length > 0 ? pendingRequests.map(req => (
            <div key={req.id} className="bg-slate-900 text-white p-6 rounded-3xl mb-4 shadow-xl">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center text-xs font-bold overflow-hidden">
                  {req.profiles?.avatar_url ? <img src={req.profiles.avatar_url} className="w-full h-full object-cover" /> : req.profiles?.full_name[0]}
                </div>
                <div>
                  <p className="text-sm font-bold">{req.profiles?.full_name}</p>
                </div>
              </div>
              <div className="flex gap-2">
                <button onClick={() => handleUpdateStatus(req.id, 'accepted')} className="flex-1 bg-white text-slate-900 py-2.5 rounded-xl text-xs font-bold hover:bg-emerald-50 transition-all">Accept</button>
                <button onClick={() => handleUpdateStatus(req.id, 'ignored')} className="flex-1 bg-slate-800 text-slate-300 py-2.5 rounded-xl text-xs font-bold hover:bg-slate-700 transition-all">Ignore</button>
              </div>
            </div>
          )) : (
            <p className="text-slate-400 text-xs italic bg-slate-50 p-6 rounded-3xl border border-dashed border-slate-200">No pending invitations.</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default ChefTable;
