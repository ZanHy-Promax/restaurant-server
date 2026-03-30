const { createProxyMiddleware } = require('http-proxy-middleware');

const createServiceProxy = (target, pathRewrites = {}) => {
  return createProxyMiddleware({
    target,
    changeOrigin: true,
    pathRewrite: pathRewrites,
    logLevel: 'debug',
    secure: false,
    onProxyReq: (proxyReq, req, _res) => {
      if (req.body && (req.method === 'POST' || req.method === 'PUT' || req.method === 'PATCH')) {
        const bodyData = JSON.stringify(req.body);
        proxyReq.removeHeader('content-length');
        proxyReq.removeHeader('transfer-encoding');
        proxyReq.setHeader('Content-Type', 'application/json; charset=utf-8');
        proxyReq.setHeader('Content-Length', Buffer.byteLength(bodyData, 'utf8'));
        proxyReq.write(bodyData);
      }
    },
    onProxyRes: (proxyRes, req, res) => {
      const contentType = proxyRes.headers['content-type'];
      if (contentType && contentType.includes('application/json') && !contentType.includes('charset')) {
        proxyRes.headers['content-type'] = 'application/json; charset=utf-8';
      }
    },
    onError: (err, req, res) => {
      console.error('Proxy error:', err);
      res.writeHead(500, {
        'Content-Type': 'application/json; charset=utf-8'
      });
      res.end(JSON.stringify({
        message: 'Proxy error',
        error: err.message,
        target,
        url: req.url,
        method: req.method
      }), 'utf8');
    }
  });
};

const createImageServiceProxy = () => {
  return createProxyMiddleware({
    target: 'http://localhost:3007',
    changeOrigin: true,
    pathRewrite: {
      '^/api/images/storage/stats$': '/api/storage/stats',
      '^/api/images/cleanup$': '/api/cleanup'
    },
    logLevel: 'debug',
    secure: false,
    onProxyRes: (proxyRes, req, res) => {
      const contentType = proxyRes.headers['content-type'];
      if (contentType && contentType.includes('application/json') && !contentType.includes('charset')) {
        proxyRes.headers['content-type'] = 'application/json; charset=utf-8';
      }
    },
    onError: (err, req, res) => {
      console.error('Proxy error:', err);
      res.writeHead(500, {
        'Content-Type': 'application/json; charset=utf-8'
      });
      res.end(JSON.stringify({
        message: 'Proxy error',
        error: err.message,
        target: 'http://localhost:3007',
        url: req.url,
        method: req.method
      }), 'utf8');
    }
  });
};

module.exports = {
  createServiceProxy,
  createImageServiceProxy
};
