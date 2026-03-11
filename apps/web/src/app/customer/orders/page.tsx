'use client';
import { useState, useEffect } from 'react';
import { useAuthStore } from '@/store/auth.store';
import { useRouter, useSearchParams } from 'next/navigation';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/v1';
function apiCall(path: string, token: string, options?: any) {
  return fetch(`${API}${path}`, {
    ...options,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', ...options?.headers },
  }).then(r => r.json());
}
function formatNaira(n: number) { return '₦' + Number(n).toLocaleString('en-NG'); }

const STATUS_STEPS = ['PENDING','CONFIRMED','PROCESSING','READY_FOR_DISPATCH','IN_TRANSIT','DELIVERING','DELIVERED'];

function StatusBadge({ status }: { status: string }) {
  const colors: any = {
    PENDING:            { color:'#92400E', bg:'#FEF3C7' },
    CONFIRMED:          { color:'#1D4ED8', bg:'#EFF6FF' },
    PROCESSING:         { color:'#5B21B6', bg:'#F5F3FF' },
    READY_FOR_DISPATCH: { color:'#065F46', bg:'#ECFDF5' },
    IN_TRANSIT:         { color:'#0369A1', bg:'#E0F2FE' },
    DELIVERING:         { color:'#B45309', bg:'#FFFBEB' },
    DELIVERED:          { color:'#065F46', bg:'#ECFDF5' },
    CANCELLED:          { color:'#B91C1C', bg:'#FEE2E2' },
  };
  const c = colors[status] || { color:'#374151', bg:'#F3F4F6' };
  return <span style={{ fontSize:12, fontWeight:700, color:c.color, background:c.bg, padding:'3px 12px', borderRadius:20 }}>{status.replace(/_/g,' ')}</span>;
}

export default function CustomerOrders() {
  const { user, accessToken, logout } = useAuthStore();
  const router       = useRouter();
  const searchParams = useSearchParams();
  const [hydrated,  setHydrated]  = useState(false);
  const [orders,    setOrders]    = useState<any[]>([]);
  const [loading,   setLoading]   = useState(true);
  const [selected,  setSelected]  = useState<any>(null);
  const [verifying, setVerifying] = useState(false);
  const [verifyMsg, setVerifyMsg] = useState('');

  async function loadOrders() {
    setLoading(true);
    try {
      const res = await apiCall('/orders/my', accessToken!);
      setOrders(Array.isArray(res) ? res : []);
    } finally { setLoading(false); }
  }

  async function verifyPayment(reference: string) {
    setVerifying(true);
    try {
      const res = await apiCall(`/orders/verify/${reference}`, accessToken!, { method: 'POST' });
      if (res.paymentStatus === 'PAID') {
        setVerifyMsg('✅ Payment confirmed! Your order is being processed.');
      } else {
        setVerifyMsg('⚠️ Payment received but still processing. Refresh in a moment.');
      }
    } catch {
      setVerifyMsg('⚠️ Could not verify payment. Please contact support.');
    } finally {
      setVerifying(false);
      loadOrders();
    }
  }

  useEffect(() => { setHydrated(true); }, []);

  useEffect(() => {
    if (!hydrated) return;
    if (!user || user.role !== 'CUSTOMER') { router.push('/login'); return; }

    const reference = searchParams.get('reference') || searchParams.get('trxref');

    if (reference) {
      verifyPayment(reference).then(() => loadOrders());
    } else {
      loadOrders();
    }
  }, [hydrated, user]);

  if (!hydrated || !user) return (
    <div style={{ minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', background:'#F3F7F4' }}>
      <div style={{ textAlign:'center' }}>
        <div style={{ width:40, height:40, border:'3px solid #E2EBE6', borderTopColor:'#1B4D35', borderRadius:'50%', animation:'spin 0.8s linear infinite', margin:'0 auto 12px' }}/>
        <p style={{ color:'#6B7280', fontSize:14 }}>Loading…</p>
      </div>
      <style>{'@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}'}</style>
    </div>
  );

  return (
    <div style={{ minHeight:'100vh', background:'#F3F7F4', fontFamily:"'DM Sans',sans-serif" }}>
      <style>{'@import url(https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;600;700;800&display=swap)'}</style>

      {/* Header */}
      <div style={{ background:'#1B4D35', padding:'0 24px', height:56, display:'flex', alignItems:'center', justifyContent:'space-between' }}>
        <div style={{ display:'flex', alignItems:'center', gap:10 }}>
          <button onClick={() => router.push('/customer/shop')} style={{ background:'rgba(255,255,255,0.1)', border:'none', borderRadius:7, padding:'5px 12px', color:'rgba(255,255,255,0.8)', fontSize:13, cursor:'pointer' }}>← Shop</button>
          <p style={{ color:'#f0fdf4', fontWeight:800, fontSize:15, margin:0 }}>My Orders</p>
        </div>
        <div style={{ display:'flex', gap:10, alignItems:'center' }}>
          <span style={{ color:'rgba(255,255,255,0.6)', fontSize:13 }}>{user.name}</span>
          <button onClick={async()=>{await logout();router.push('/login');}} style={{ background:'none', border:'1px solid rgba(255,255,255,0.2)', borderRadius:8, padding:'6px 12px', color:'rgba(255,255,255,0.6)', fontSize:12, cursor:'pointer' }}>Sign Out</button>
        </div>
      </div>

      <div style={{ padding:24, maxWidth:900, margin:'0 auto' }}>

        {verifying && (
          <div style={{ background:'#EFF6FF', border:'1px solid #BFDBFE', borderRadius:10, padding:'14px 18px', marginBottom:20, fontSize:14, color:'#1D4ED8', fontWeight:600 }}>
            ⏳ Verifying your payment…
          </div>
        )}

        {verifyMsg && (
          <div style={{ background: verifyMsg.startsWith('✅') ? '#ECFDF5' : '#FFFBEB', border:`1px solid ${verifyMsg.startsWith('✅') ? '#6EE7B7' : '#FCD34D'}`, borderRadius:10, padding:'14px 18px', marginBottom:20, fontSize:14, fontWeight:600, color: verifyMsg.startsWith('✅') ? '#065F46' : '#92400E' }}>
            {verifyMsg}
          </div>
        )}

        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:20 }}>
          <h1 style={{ fontSize:22, fontWeight:800, margin:0 }}>Order History</h1>
          <button onClick={() => router.push('/customer/shop')} style={{ background:'#1B4D35', color:'#fff', border:'none', borderRadius:8, padding:'9px 18px', fontSize:13, fontWeight:700, cursor:'pointer' }}>+ New Order</button>
        </div>

        {loading ? (
          <div style={{ textAlign:'center', padding:60, color:'#6B7280' }}>Loading orders…</div>
        ) : orders.length === 0 ? (
          <div style={{ textAlign:'center', padding:60, background:'#fff', borderRadius:12, border:'1px solid #E2EBE6' }}>
            <p style={{ fontSize:40, margin:'0 0 12px' }}>📦</p>
            <p style={{ fontSize:16, fontWeight:700, margin:'0 0 6px' }}>No orders yet</p>
            <p style={{ color:'#6B7280', fontSize:14, margin:'0 0 20px' }}>Start shopping to place your first order</p>
            <button onClick={() => router.push('/customer/shop')} style={{ background:'#1B4D35', color:'#fff', border:'none', borderRadius:8, padding:'10px 24px', fontSize:14, fontWeight:700, cursor:'pointer' }}>Browse Products</button>
          </div>
        ) : (
          <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
            {orders.map(order => (
              <div key={order.id} style={{ background:'#fff', border:'1px solid #E2EBE6', borderRadius:12, overflow:'hidden' }}>

                {/* Order header */}
                <div
                  onClick={() => setSelected(selected?.id === order.id ? null : order)}
                  style={{ padding:'14px 18px', display:'flex', justifyContent:'space-between', alignItems:'center', cursor:'pointer', borderBottom: selected?.id === order.id ? '1px solid #E2EBE6' : 'none' }}>
                  <div>
                    <p style={{ fontWeight:800, fontSize:15, margin:'0 0 3px' }}>{order.orderNumber}</p>
                    <p style={{ fontSize:12, color:'#6B7280', margin:0 }}>
                      {new Date(order.createdAt).toLocaleDateString('en-NG', { day:'numeric', month:'short', year:'numeric' })} · {order.items?.length} item{order.items?.length !== 1 ? 's' : ''}
                    </p>
                  </div>
                  <div style={{ display:'flex', gap:12, alignItems:'center' }}>
                    <StatusBadge status={order.status} />
                    <span style={{ fontSize:16, fontWeight:800, color:'#1B4D35' }}>{formatNaira(order.totalAmount)}</span>
                    <span style={{ color:'#9CA3AF', fontSize:16 }}>{selected?.id === order.id ? '▲' : '▼'}</span>
                  </div>
                </div>

                {/* Expanded detail */}
                {selected?.id === order.id && (
                  <div style={{ padding:'16px 18px' }}>

                    {/* Progress tracker */}
                    <div style={{ marginBottom:20 }}>
                      <p style={{ fontSize:12, fontWeight:700, color:'#6B7280', textTransform:'uppercase', letterSpacing:'0.05em', margin:'0 0 12px' }}>Order Progress</p>
                      <div style={{ display:'flex', alignItems:'flex-start' }}>
                        {STATUS_STEPS.map((step, i) => {
                          const currentIdx = STATUS_STEPS.indexOf(order.status);
                          const done   = i <= currentIdx;
                          const active = i === currentIdx;
                          return (
                            <div key={step} style={{ display:'flex', alignItems:'center', flex: i < STATUS_STEPS.length - 1 ? 1 : 'none' }}>
                              <div style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:4 }}>
                                <div style={{ width:24, height:24, borderRadius:'50%', background: done ? '#1B4D35' : '#E2EBE6', display:'flex', alignItems:'center', justifyContent:'center', fontSize:11, color:'#fff', fontWeight:800, outline: active ? '3px solid #EAF3ED' : 'none' }}>
                                  {done ? '✓' : i + 1}
                                </div>
                                <p style={{ fontSize:9, color: done ? '#1B4D35' : '#9CA3AF', fontWeight: active ? 800 : 400, margin:0, textAlign:'center', width:52, lineHeight:1.3 }}>
                                  {step.replace(/_/g,' ')}
                                </p>
                              </div>
                              {i < STATUS_STEPS.length - 1 && (
                                <div style={{ flex:1, height:2, background: i < currentIdx ? '#1B4D35' : '#E2EBE6', marginBottom:20 }} />
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Items */}
                    <div style={{ marginBottom:14 }}>
                      <p style={{ fontSize:12, fontWeight:700, color:'#6B7280', textTransform:'uppercase', letterSpacing:'0.05em', margin:'0 0 8px' }}>Items Ordered</p>
                      {order.items?.map((item: any) => (
                        <div key={item.id} style={{ display:'flex', justifyContent:'space-between', fontSize:13, padding:'7px 0', borderBottom:'1px solid #F3F4F6' }}>
                          <span style={{ color:'#374151' }}>{item.product?.name} × {item.quantity} {item.product?.unit}</span>
                          <span style={{ fontWeight:700 }}>{formatNaira(item.subtotal)}</span>
                        </div>
                      ))}
                      <div style={{ display:'flex', justifyContent:'space-between', fontSize:14, fontWeight:800, padding:'10px 0 0' }}>
                        <span>Total</span>
                        <span style={{ color:'#1B4D35' }}>{formatNaira(order.totalAmount)}</span>
                      </div>
                    </div>

                    {/* Footer info */}
                    <div style={{ display:'flex', gap:16, fontSize:12, color:'#6B7280', flexWrap:'wrap', marginBottom: order.paymentStatus === 'UNPAID' ? 14 : 0 }}>
                      <span>📍 {order.deliveryAddress}</span>
                      <span>💳 {order.paymentStatus === 'PAID' ? '✅ Paid' : '❌ Unpaid'}</span>
                      {order.truck && <span>🚛 {order.truck.truckCode}</span>}
                      {order.notes && <span>📝 {order.notes}</span>}
                    </div>

                    {/* Pay now button if unpaid */}
                    {order.paymentStatus === 'UNPAID' && order.status !== 'CANCELLED' && (
                      <button onClick={async () => {
                        const pay = await apiCall(`/orders/${order.id}/pay`, accessToken!, { method:'POST' });
                        if (pay.authorizationUrl) window.location.href = pay.authorizationUrl;
                      }} style={{ padding:'10px 20px', background:'#1B4D35', color:'#fff', border:'none', borderRadius:8, fontSize:13, fontWeight:700, cursor:'pointer' }}>
                        Pay Now — {formatNaira(order.totalAmount)}
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
