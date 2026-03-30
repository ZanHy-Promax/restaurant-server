import React, { useState, useEffect, useMemo } from 'react';
import apiClient from '../services/apiClient';
import { toast } from 'react-toastify';

import TableCard from '../components/tables/TableCard';
import TableFormModal from '../components/tables/TableFormModal';
import TableDetailModal from '../components/tables/TableDetailModal';
import QRCodeModal from '../components/tables/QRCodeModal';

const TablesPage = () => {
  const [tables, setTables] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [locationFilter, setLocationFilter] = useState('all');

  // Modal states
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [selectedTableForForm, setSelectedTableForForm] = useState(null);

  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [selectedTableForDetail, setSelectedTableForDetail] = useState(null);

  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [qrData, setQrData] = useState(null);

  useEffect(() => {
    fetchTables();
  }, []);

  const fetchTables = async () => {
    try {
      setLoading(true);
      const data = await apiClient.get('/tables');
      setTables(data);
    } catch (e) {
      toast.error('Lỗi khi tải dữ liệu bàn!');
    } finally {
      setLoading(false);
    }
  };

  const handleAddTable = () => {
    setSelectedTableForForm(null);
    setFormModalOpen(true);
  };

  const handleViewDetail = (table) => {
    setSelectedTableForDetail(table);
    setDetailModalOpen(true);
  };

  const handleEditTable = (table) => {
    setDetailModalOpen(false); // Close detail
    setSelectedTableForForm(table);
    setFormModalOpen(true); // Open edit form
  };

  const handleGenerateQR = async (table) => {
    try {
      // 1. Kiểm tra key-status
      const keyStatusResponse = await apiClient.get(`/tables/${table.id}/key-status`);
      
      if (!keyStatusResponse.can_generate_qr) {
        const keyInfo = keyStatusResponse.key_info;
        const expiresAt = new Date(keyInfo.expires_at).toLocaleString('vi-VN');
        
        const isConfirm = window.confirm(
          `Bàn ${keyStatusResponse.table_name} đã có QR code đang hoạt động!\n\n` +
          `🔑 Key hiện tại: ${keyInfo.key_value.substring(0, 8)}...\n` +
          `⏰ Hết hạn lúc: ${expiresAt}\n\n` +
          `Bạn có muốn vô hiệu hóa key cũ và tạo QR code mới không?`
        );

        if (!isConfirm) return;

        await apiClient.post(`/tables/${table.id}/invalidate-keys`);
      }

      // 2. Tạo QR tĩnh
      const qrStaticData = await apiClient.post(`/tables/${table.id}/static-qrcode`);
      setQrData(qrStaticData);
      setQrModalOpen(true);
      fetchTables(); // Refresh state

    } catch (e) {
      toast.error(e.response?.data?.message || 'Lỗi khi tạo QR code');
    }
  };

  const filteredTables = useMemo(() => {
    return tables.filter(t => {
      const matchSearch = t.name.toLowerCase().includes(searchTerm.toLowerCase());
      const matchStatus = statusFilter === 'all' || t.status === statusFilter;
      const matchLoc = locationFilter === 'all' || t.location === locationFilter;
      return matchSearch && matchStatus && matchLoc;
    });
  }, [tables, searchTerm, statusFilter, locationFilter]);

  if (loading) return <div style={{ padding: '20px' }}>Đang tải dữ liệu bàn...</div>;

  return (
    <div className="page" style={{ display: 'block', opacity: 1 }}>
      <h2>Quản lý bàn</h2>
      <div className="action-bar">
        <div className="action-buttons">
          <button className="btn primary" onClick={handleAddTable}>
            <i className="fas fa-plus"></i> Thêm bàn mới
          </button>
        </div>
        <div className="search-filter">
          <div className="search-box">
            <input 
              type="text" 
              placeholder="Tìm kiếm bàn..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            <button><i className="fas fa-search"></i></button>
          </div>
          <div className="filter">
            <label><i className="fas fa-filter"></i> Lọc theo:</label>
            <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
              <option value="all">Tất cả trạng thái</option>
              <option value="Trống">Trống</option>
              <option value="Đang phục vụ">Đang phục vụ</option>
            </select>
          </div>
          <div className="filter">
            <select value={locationFilter} onChange={e => setLocationFilter(e.target.value)}>
              <option value="all">Tất cả vị trí</option>
              <option value="Tầng 1">Tầng 1</option>
              <option value="Tầng 2">Tầng 2</option>
              <option value="Sân thượng">Sân thượng</option>
              <option value="Ngoài trời">Ngoài trời</option>
            </select>
          </div>
        </div>
      </div>

      <div className="tables-grid">
        {filteredTables.map(table => (
          <TableCard 
            key={table.id} 
            table={table} 
            onViewDetail={handleViewDetail}
            onGenerateQR={handleGenerateQR}
          />
        ))}

        {filteredTables.length === 0 && (
          <div className="empty-message" style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '50px 0' }}>
            <i className="fas fa-table" style={{ fontSize: '48px', color: '#ccc', marginBottom: '15px' }}></i>
            <h3>Không có bàn nào</h3>
            <p>Hãy thêm bàn mới để hiển thị tại đây</p>
            <button className="btn primary" onClick={handleAddTable} style={{ marginTop: '15px' }}>
              <i className="fas fa-plus"></i> Thêm bàn mới
            </button>
          </div>
        )}
      </div>

      {/* Modals */}
      <TableFormModal 
        isOpen={formModalOpen} 
        onClose={() => setFormModalOpen(false)}
        tableData={selectedTableForForm}
        onSuccess={fetchTables}
      />
      
      <TableDetailModal 
        isOpen={detailModalOpen}
        table={selectedTableForDetail}
        onClose={() => setDetailModalOpen(false)}
        onEdit={handleEditTable}
        onGenerateQR={handleGenerateQR}
        onDeleteSuccess={fetchTables}
      />

      <QRCodeModal 
        isOpen={qrModalOpen}
        qrData={qrData}
        onClose={() => setQrModalOpen(false)}
      />
    </div>
  );
};

export default TablesPage;
