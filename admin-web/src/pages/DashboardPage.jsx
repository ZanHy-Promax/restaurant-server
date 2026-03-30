import React, { useState, useEffect } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Filler,
  Title,
  Tooltip,
  Legend
} from 'chart.js';
import { Line, Bar } from 'react-chartjs-2';
import apiClient from '../services/apiClient';
import { useSocket } from '../hooks/useSocket';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Filler,
  Title,
  Tooltip,
  Legend
);

const formatCurrency = (amount) => {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
};

const DashboardPage = () => {
  const [stats, setStats] = useState({
    activeTables: 0,
    emptyTables: 0,
    totalTables: 0,
    todayOrders: 0,
    totalOrders: 0,
    cookingItems: 0,
    lowInventory: 0,
    totalUsers: 0,
    totalFoods: 0,
    todayRevenue: 0,
    tableUsageRate: 0,
    paidOrders: 0
  });

  const [storage, setStorage] = useState({
    foodTotal: 0, foodSize: 0, userTotal: 0, tempTotal: 0
  });

  const [recentOrders, setRecentOrders] = useState([]);
  
  // Revenue Chart State
  const [revenueData, setRevenueData] = useState({ labels: [], data: [] });
  const [chartPeriod, setChartPeriod] = useState(7);
  const [chartType, setChartType] = useState('line');
  const [revenueSummary, setRevenueSummary] = useState({ total: 0, avg: 0, max: 0 });

  const [loading, setLoading] = useState(true);

  async function loadDashboardData() {
    try {
      setLoading(true);

      const [tables, kitchen, lowStock, users, foods, storageStats] = await Promise.allSettled([
        apiClient.get('/tables'),
        apiClient.get('/kitchen/stats'),
        apiClient.get('/inventory/low-stock/list'),
        apiClient.get('/users'),
        apiClient.get('/menu/foods'),
        apiClient.get('/images/storage/stats')
      ]);

      const today = new Date().toISOString().split('T')[0];
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      const tomorrowStr = tomorrow.toISOString().split('T')[0];
      
      const ordersRes = await apiClient.get(`/orders?from_date=${today}&to_date=${tomorrowStr}`).catch(() => []);
      const allOrdersRes = await apiClient.get('/orders').catch(() => []);

      // Calculate Stats
      let t_active = 0, t_empty = 0, t_total = 0;
      if (tables.status === 'fulfilled') {
        const tData = tables.value;
        t_total = tData.length;
        t_active = tData.filter(t => t.status?.toLowerCase().includes('đang') || t.status === 'Occupied').length;
        t_empty = tData.filter(t => t.status === 'Trống' || t.status === 'Available').length;
      }

      const o_today = ordersRes.length || 0;
      const o_total = allOrdersRes.length || 0;
      const o_paid = allOrdersRes.filter(o => o.status === 'Đã thanh toán').length;
      
      const paidToday = ordersRes.filter(o => o.status === 'Đã thanh toán');
      const revToday = paidToday.reduce((sum, o) => sum + parseFloat(o.total || 0), 0);

      setStats({
        activeTables: t_active,
        emptyTables: t_empty,
        totalTables: t_total,
        tableUsageRate: t_total ? Math.round((t_active / t_total) * 100) : 0,
        todayOrders: o_today,
        totalOrders: o_total,
        paidOrders: o_paid,
        todayRevenue: revToday,
        cookingItems: kitchen.status === 'fulfilled' ? kitchen.value?.cooking_count : 0,
        lowInventory: lowStock.status === 'fulfilled' ? lowStock.value?.length : 0,
        totalUsers: users.status === 'fulfilled' ? users.value?.length : 0,
        totalFoods: foods.status === 'fulfilled' ? foods.value?.length : 0
      });

      if (storageStats.status === 'fulfilled') {
        setStorage({
          foodTotal: storageStats.value.foods?.total || 0,
          foodSize: storageStats.value.foods?.sizeMB || 0,
          userTotal: storageStats.value.users?.total || 0,
          tempTotal: storageStats.value.temp?.total || 0
        });
      }

      setRecentOrders(ordersRes.slice(0, 5));

    } catch (error) {
      console.error('Failed to load dashboard:', error);
    } finally {
      setLoading(false);
    }
  }

  async function loadRevenueChart(period) {
    try {
      const endDate = new Date();
      const startDate = new Date();
      startDate.setDate(endDate.getDate() - period + 1);
      startDate.setHours(0, 0, 0, 0);
      endDate.setHours(23, 59, 59, 999);

      const fromDate = startDate.toISOString().split('T')[0];
      const toDate = endDate.toISOString().split('T')[0];

      const orders = await apiClient.get(`/orders?from_date=${fromDate}&to_date=${toDate}`);
      const paidOrders = orders.filter(o => ['Đã thanh toán', 'Hoàn thành'].includes(o.status));

      const revenueByDate = {};
      for (let i = 0; i < period; i++) {
        const d = new Date(startDate);
        d.setDate(startDate.getDate() + i);
        revenueByDate[d.toISOString().split('T')[0]] = 0;
      }

      paidOrders.forEach(o => {
        const d = new Date(o.order_time).toISOString().split('T')[0];
        if (revenueByDate[d] !== undefined) {
          revenueByDate[d] += parseFloat(o.total || 0);
        }
      });

      const labels = Object.keys(revenueByDate).map(d => new Date(d).toLocaleDateString('vi-VN', { month: 'short', day: 'numeric' }));
      const data = Object.values(revenueByDate);

      setRevenueData({ labels, data });

      const total = data.reduce((a, b) => a + b, 0);
      setRevenueSummary({
        total,
        avg: total / period,
        max: Math.max(...data, 0)
      });
    } catch (e) {
      console.error('Failed to load chart data:', e);
    }
  }

  useSocket({
    'order_status_updated': loadDashboardData,
    'new_order': loadDashboardData
  });

  useEffect(() => {
    loadDashboardData();
    const interval = setInterval(loadDashboardData, 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    loadRevenueChart(chartPeriod);
  }, [chartPeriod]);

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false }
    },
    scales: {
      y: { beginAtZero: true }
    }
  };

  const chartDataObj = {
    labels: revenueData.labels,
    datasets: [{
      label: 'Doanh thu (VNĐ)',
      data: revenueData.data,
      backgroundColor: chartType === 'bar' ? 'rgba(54, 162, 235, 0.6)' : 'rgba(54, 162, 235, 0.1)',
      borderColor: 'rgba(54, 162, 235, 1)',
      borderWidth: 2,
      fill: chartType === 'line',
      tension: 0.4
    }]
  };

  if (loading) return <div style={{ padding: '20px' }}>Đang tải dữ liệu...</div>;

  return (
    <div className="page" id="dashboard" style={{ display: 'block', opacity: 1 }}>
      <h2>Tổng quan</h2>
      <div className="stats-container">
        <div className="stat-card">
          <div className="stat-icon"><i className="fas fa-table"></i></div>
          <div className="stat-info">
            <h3>Bàn đang phục vụ</h3>
            <div className="stat-number">{stats.activeTables}</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon"><i className="fas fa-shopping-cart"></i></div>
          <div className="stat-info">
            <h3>Đơn hàng hôm nay</h3>
            <div className="stat-number">{stats.todayOrders}</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon"><i className="fas fa-fire"></i></div>
          <div className="stat-info">
            <h3>Món ăn đang chế biến</h3>
            <div className="stat-number">{stats.cookingItems}</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon"><i className="fas fa-exclamation-triangle"></i></div>
          <div className="stat-info">
            <h3>Nguyên liệu sắp hết</h3>
            <div className="stat-number">{stats.lowInventory}</div>
          </div>
        </div>
        
        <div className="stat-card">
          <div className="stat-icon"><i className="fas fa-users"></i></div>
          <div className="stat-info">
            <h3>Tổng số người dùng</h3>
            <div className="stat-number">{stats.totalUsers}</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon"><i className="fas fa-utensils"></i></div>
          <div className="stat-info">
            <h3>Tổng số món ăn</h3>
            <div className="stat-number">{stats.totalFoods}</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon"><i className="fas fa-chair"></i></div>
          <div className="stat-info">
            <h3>Bàn trống</h3>
            <div className="stat-number">{stats.emptyTables}</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon"><i className="fas fa-money-bill-wave"></i></div>
          <div className="stat-info">
            <h3>Doanh thu hôm nay</h3>
            <div className="stat-number">{formatCurrency(stats.todayRevenue)}</div>
          </div>
        </div>
      </div>

      <div className="detailed-stats" style={{ display: 'flex', gap: '20px', marginTop: '20px' }}>
        <div className="stats-section" style={{ flex: 1 }}>
          <h3><i className="fas fa-chart-bar"></i> Thống kê hệ thống</h3>
          <div className="stats-grid">
            <div className="stats-item"><span>Tổng số bàn:</span> <strong>{stats.totalTables}</strong></div>
            <div className="stats-item"><span>Tỷ lệ bàn sử dụng:</span> <strong>{stats.tableUsageRate}%</strong></div>
            <div className="stats-item"><span>Tổng đơn hàng:</span> <strong>{stats.totalOrders}</strong></div>
            <div className="stats-item"><span>Đơn đã thanh toán:</span> <strong>{stats.paidOrders}</strong></div>
          </div>
        </div>

        <div className="stats-section" style={{ flex: 1 }}>
          <h3><i className="fas fa-images"></i> Thống kê lưu trữ</h3>
          <div className="stats-grid">
            <div className="stats-item"><span>Ảnh món ăn:</span> <strong>{storage.foodTotal} files</strong></div>
            <div className="stats-item"><span>Dung lượng ảnh:</span> <strong>{storage.foodSize} MB</strong></div>
            <div className="stats-item"><span>Ảnh người dùng:</span> <strong>{storage.userTotal} files</strong></div>
            <div className="stats-item"><span>File tạm thời:</span> <strong>{storage.tempTotal} files</strong></div>
          </div>
        </div>
      </div>

      <div className="recent-orders" style={{ marginTop: '20px' }}>
        <h3>Đơn hàng gần đây</h3>
        <table>
          <thead>
            <tr>
              <th>Mã đơn</th>
              <th>Bàn</th>
              <th>Thời gian</th>
              <th>Tổng tiền</th>
              <th>Trạng thái</th>
            </tr>
          </thead>
          <tbody>
            {recentOrders.map(order => (
              <tr key={order.id}>
                <td>{order.id}</td>
                <td>{order.table_name || 'Mang đi'}</td>
                <td>{new Date(order.order_time).toLocaleString('vi-VN')}</td>
                <td>{formatCurrency(order.total || 0)}</td>
                <td>
                  <span className={`status ${order.status === 'Đã thanh toán' ? 'completed' : 'pending'}`}>
                    {order.status}
                  </span>
                </td>
              </tr>
            ))}
            {recentOrders.length === 0 && (
              <tr><td colSpan="5" style={{ textAlign: 'center' }}>Chưa có đơn hàng nào</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="revenue-charts" style={{ marginTop: '20px' }}>
        <h3><i className="fas fa-chart-line"></i> Biểu đồ doanh thu</h3>
        <div className="chart-controls" style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '15px' }}>
          <div className="time-filter">
            {[7, 30, 90].map(days => (
              <button 
                key={days} 
                className={`btn ${chartPeriod === days ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setChartPeriod(days)}
                style={{ marginRight: '10px' }}
              >
                {days} ngày
              </button>
            ))}
          </div>
          <div className="chart-type-toggle">
            <button className={`btn ${chartType === 'line' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setChartType('line')} style={{ marginRight: '10px' }}>Đường</button>
            <button className={`btn ${chartType === 'bar' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setChartType('bar')}>Cột</button>
          </div>
        </div>
        
        <div className="chart-container" style={{ height: '300px', width: '100%' }}>
          {chartType === 'line' ? <Line options={chartOptions} data={chartDataObj} /> : <Bar options={chartOptions} data={chartDataObj} />}
        </div>
        
        <div className="chart-summary" style={{ display: 'flex', justifyContent: 'space-around', marginTop: '15px', padding: '15px', background: '#f5f5f5', borderRadius: '8px' }}>
          <div><span>Tổng doanh thu:</span> <strong>{formatCurrency(revenueSummary.total)}</strong></div>
          <div><span>Trung bình/ngày:</span> <strong>{formatCurrency(revenueSummary.avg)}</strong></div>
          <div><span>Ngày cao nhất:</span> <strong>{formatCurrency(revenueSummary.max)}</strong></div>
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;

