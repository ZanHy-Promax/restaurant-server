import React, { useState, useEffect } from 'react';
import apiClient from '../services/apiClient';
import { toast } from 'react-toastify';
import { useSocket } from '../hooks/useSocket';

const normalizeStatusString = (statusStr = '') => {
  return statusStr.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
};

const getStatusCategory = (status) => {
  if (!status) return 'waiting';
  
  const normalized = normalizeStatusString(status);
  
  if (normalized.includes('hoan') || normalized.includes('thanh')) {
    return 'completed';
  }
  if (normalized.includes('dang') || normalized.includes('che bien') || normalized.includes('ang')) {
    return 'cooking';
  }
  // Default fallback
  return 'waiting';
};

const KitchenOrderCard = ({ item, category, onUpdateStatus }) => {
  const updatedAt = new Date(item.updated_at || item.created_at);
  const now = new Date();
  const timeDiff = Math.floor((now - updatedAt) / 60000);
  const timeText = timeDiff <= 0 ? 'Vừa xong' : `${timeDiff} phút trước`;

  return (
    <div className="queue-item">
      <div className="queue-item-header">
        <div className="queue-item-table">{item.table_name || `Bàn ${item.table_id || 'N/A'}`}</div>
        <div className="queue-item-time">{timeText}</div>
      </div>
      <div className="queue-item-food">{item.food_name || item.name}</div>
      <div className="queue-item-quantity">Số lượng: {item.quantity} </div>
      
      {item.note && (
        <div className="queue-item-note" style={{ fontStyle: 'italic', fontSize: '13px', color: '#e67e22', marginTop: '5px' }}>
          *Ghi chú: {item.note}
        </div>
      )}

      <div className="queue-item-actions" style={{ marginTop: '10px' }}>
        {category === 'waiting' && (
          <button className="btn secondary" onClick={() => onUpdateStatus(item.id, 'Đang chế biến')}>
            Bắt đầu chế biến
          </button>
        )}
        {category === 'cooking' && (
          <button className="btn primary" onClick={() => onUpdateStatus(item.id, 'Hoàn thành')}>
            Hoàn thành
          </button>
        )}
      </div>
    </div>
  );
};

const KitchenPage = () => {
  const [stats, setStats] = useState({ pending_count: 0, cooking_count: 0, completed_count: 0 });
  const [queueCategories, setQueueCategories] = useState({ waiting: [], cooking: [], completed: [] });
  const [loading, setLoading] = useState(true);

  const fetchKitchenData = async () => {
    setLoading(true);
    try {
      const [statsRes, queueRes] = await Promise.all([
         apiClient.get('/kitchen/stats'),
         apiClient.get('/kitchen/queue')
      ]);

      setStats({
        pending_count: statsRes.pending_count || 0,
        cooking_count: statsRes.cooking_count || 0,
        completed_count: statsRes.completed_count || 0
      });

      const waiting = [];
      const cooking = [];
      const completed = [];

      (queueRes || []).forEach(item => {
        const cat = getStatusCategory(item.status);
        if (cat === 'waiting') waiting.push(item);
        else if (cat === 'cooking') cooking.push(item);
        else if (cat === 'completed') completed.push(item);
      });

      setQueueCategories({ waiting, cooking, completed });
    } catch (e) {
      toast.error('Lỗi khi tải dữ liệu nhà bếp!');
    } finally {
      setLoading(false);
    }
  };

  useSocket({
    'queue_status_updated': fetchKitchenData,
    'new_order_items': fetchKitchenData,
    'completed_items_cleared': fetchKitchenData,
    'queue_item_delivered': fetchKitchenData,
    'new_order': fetchKitchenData
  });

  useEffect(() => {
    fetchKitchenData();
    // Refresh 30s as fallback
    const intervalId = setInterval(fetchKitchenData, 30000);
    return () => clearInterval(intervalId);
  }, []);

  const handleUpdateStatus = async (itemId, newStatus) => {
    try {
      await apiClient.put(`/kitchen/queue/${itemId}/status`, { status: newStatus });
      toast.success(`Đã cập nhật: ${newStatus}`);
      fetchKitchenData();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Không thể cập nhật trạng thái');
    }
  };

  const handleClearCompleted = async () => {
    if (window.confirm('Bạn có chắc chắn muốn xóa tất cả món đã hoàn thành?')) {
      try {
        const res = await apiClient.delete('/kitchen/queue/completed');
        toast.success(res.message || 'Xóa hoàn tất');
        fetchKitchenData();
      } catch (error) {
        toast.error('Lỗi xóa lịch sử hoàn thành');
      }
    }
  };

  return (
    <div className="page" style={{ display: 'block', opacity: 1 }}>
      <h2>Quản lý nhà bếp</h2>
      
      <div className="action-bar" style={{ justifyContent: 'space-between' }}>
        <button className="btn secondary" onClick={fetchKitchenData} disabled={loading}>
          <i className="fas fa-sync-alt"></i> {loading ? 'Đang tải...' : 'Làm mới'}
        </button>
        <button className="btn warning" onClick={handleClearCompleted}>
          <i className="fas fa-trash"></i> Xóa món đã hoàn thành
        </button>
      </div>

      <div className="kitchen-stats">
        <div className="stat-pill waiting">
          <span className="label">Chờ chế biến:</span>
          <span className="value">{stats.pending_count}</span>
        </div>
        <div className="stat-pill cooking">
          <span className="label">Đang chế biến:</span>
          <span className="value">{stats.cooking_count}</span>
        </div>
        <div className="stat-pill completed">
          <span className="label">Hoàn thành:</span>
          <span className="value">{stats.completed_count}</span>
        </div>
      </div>

      <div className="kitchen-queue" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '20px', alignItems: 'start' }}>
        
        {/* Waiting Column */}
        <div className="queue-column" style={{ background: '#f8f9fa', padding: '15px', borderRadius: '8px' }}>
          <h3 style={{ borderBottom: '2px solid #e74c3c', paddingBottom: '10px' }}>Chờ chế biến</h3>
          <div className="queue-items" style={{ marginTop: '15px', maxHeight: '70vh', overflowY: 'auto' }}>
            {queueCategories.waiting.length === 0 ? (
              <div className="empty-message" style={{ textAlign: 'center', color: '#999', padding: '20px 0' }}>Không có món đang chờ</div>
            ) : (
              queueCategories.waiting.map(item => (
                <KitchenOrderCard key={item.id} item={item} category="waiting" onUpdateStatus={handleUpdateStatus} />
              ))
            )}
          </div>
        </div>

        {/* Cooking Column */}
        <div className="queue-column" style={{ background: '#f8f9fa', padding: '15px', borderRadius: '8px' }}>
          <h3 style={{ borderBottom: '2px solid #f39c12', paddingBottom: '10px' }}>Đang chế biến</h3>
          <div className="queue-items" style={{ marginTop: '15px', maxHeight: '70vh', overflowY: 'auto' }}>
            {queueCategories.cooking.length === 0 ? (
              <div className="empty-message" style={{ textAlign: 'center', color: '#999', padding: '20px 0' }}>Không có món đang nấu</div>
            ) : (
              queueCategories.cooking.map(item => (
                <KitchenOrderCard key={item.id} item={item} category="cooking" onUpdateStatus={handleUpdateStatus} />
              ))
            )}
          </div>
        </div>

        {/* Completed Column */}
        <div className="queue-column" style={{ background: '#f8f9fa', padding: '15px', borderRadius: '8px' }}>
          <h3 style={{ borderBottom: '2px solid #2ecc71', paddingBottom: '10px' }}>Hoàn thành</h3>
          <div className="queue-items" style={{ marginTop: '15px', maxHeight: '70vh', overflowY: 'auto' }}>
            {queueCategories.completed.length === 0 ? (
              <div className="empty-message" style={{ textAlign: 'center', color: '#999', padding: '20px 0' }}>Không có món hoàn thành</div>
            ) : (
              queueCategories.completed.map(item => (
                <KitchenOrderCard key={item.id} item={item} category="completed" onUpdateStatus={handleUpdateStatus} />
              ))
            )}
          </div>
        </div>

      </div>
    </div>
  );
};

export default KitchenPage;
