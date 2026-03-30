const Order = require('../../shared/models/Order');
const PaymentRequest = require('../../shared/models/PaymentRequest');
const Payment = require('../../shared/models/Payment');
const Table = require('../../shared/models/Table');
const TableKey = require('../../shared/models/TableKey');

const getWaitingPayments = async (req, res) => {
  try {
    const requests = await PaymentRequest.find({ status: 'waiting' })
      .populate('tableId')
      .sort({ requestTime: 1 });

    const formattedRequests = requests.map(req => {
        return {
            id: req._id,
            table_id: req.tableId ? req.tableId._id : null,
            table_name: req.tableId ? req.tableId.name : 'Không xác định',
            total: req.total,
            status: req.status,
            request_time: req.requestTime,
            order_ids: req.sessionOrderIds
        };
    });

    res.json(formattedRequests);
  } catch (error) {
    console.error('Error fetching payment requests:', error);
    res.status(500).json({ message: 'Lỗi khi lấy danh sách yêu cầu thanh toán' });
  }
};

const createPaymentRequest = async (req, res) => {
  const { order_id, table_id, table_key, amount, order_ids = [], order_count } = req.body;

  if (!order_id || !table_id || !amount) {
    return res.status(400).json({ message: 'Thiếu thông tin yêu cầu thanh toán' });
  }

  try {
    const existing = await PaymentRequest.findOne({
      tableId: table_id,
      tableKey: table_key,
      status: 'waiting'
    });

    if (existing) {
      if (req.io) {
        req.io.emit('new_payment_request', {
          id: existing._id, table_id, amount
        });
      }
      return res.status(200).json({ message: 'Yêu cầu thanh toán đã tồn tại', id: existing._id });
    }

    const newRequest = await PaymentRequest.create({
        orderId: order_id,
        tableId: table_id,
        tableKey: table_key,
        total: amount,
        sessionOrderIds: order_ids,
        status: 'waiting',
        requestTime: new Date()
    });

    if (req.io) {
      req.io.emit('new_payment_request', {
        id: newRequest._id,
        table_id,
        amount,
        request_time: newRequest.requestTime
      });
    }

    res.status(201).json({ message: 'Tạo yêu cầu thanh toán thành công', id: newRequest._id });
  } catch (error) {
    console.error('Error creating payment request:', error);
    res.status(500).json({ message: 'Lỗi khi tạo yêu cầu thanh toán' });
  }
};

const processCashPayment = async (req, res) => {
  const { request_id, amount } = req.body;

  if (!request_id || !amount) {
    return res.status(400).json({ message: 'Thiếu request_id hoặc amount' });
  }

  try {
    const payRequest = await PaymentRequest.findById(request_id);

    if (!payRequest) {
      return res.status(404).json({ message: 'Không tìm thấy yêu cầu thanh toán' });
    }

    if (payRequest.status !== 'waiting') {
      return res.status(400).json({ message: 'Yêu cầu thanh toán đã giải quyết' });
    }

    payRequest.status = 'completed';
    await payRequest.save();

    const payment = await Payment.create({
        orderId: payRequest.orderId,
        tableId: payRequest.tableId,
        tableKey: payRequest.tableKey,
        sessionOrderIds: payRequest.sessionOrderIds,
        amount: amount,
        method: 'cash',
        paidAt: new Date()
    });

    await Order.updateMany(
      { _id: { $in: payRequest.sessionOrderIds } },
      { $set: { status: 'Đã thanh toán', paymentStatus: 'paid' } }
    );

    await Table.findByIdAndUpdate(payRequest.tableId, { status: 'Trống', is_buffet: false });
    await TableKey.updateMany({ tableId: payRequest.tableId }, { $set: { isValid: false } });

    if (req.io) {
        req.io.emit('payment_completed', {
            request_id: request_id,
            table_id: payRequest.tableId,
            amount: amount,
            method: 'cash'
        });
    }

    res.json({
      message: 'Thanh toán tiền mặt thành công',
      payment_id: payment._id,
      table_id: payRequest.tableId,
      order_ids: payRequest.sessionOrderIds
    });

  } catch (error) {
    console.error('Error processing cash payment:', error);
    res.status(500).json({ message: 'Lỗi khi thanh toán tiền mặt' });
  }
};

const getPaymentHistory = async (req, res) => {
  try {
    const history = await Payment.find().sort({ paidAt: -1 }).limit(100);
    const formatted = history.map(p => ({
        id: p._id,
        order_id: p.orderId,
        table_id: p.tableId,
        amount: p.amount,
        method: p.method,
        paid_at: p.paidAt
    }));
    res.json(formatted);
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Lỗi lấy lịch sử thanh toán' });
  }
};

module.exports = {
  getWaitingPayments,
  createPaymentRequest,
  processCashPayment,
  getPaymentHistory
};
