// pages/api/proxy/[...params].js
import { createProxyMiddleware } from 'http-proxy-middleware';
import axios from 'axios';

// Consul service discovery function
async function getServiceFromConsul(serviceName) {
  try {
    const response = await axios.get(`http://localhost:8500/v1/catalog/service/${serviceName}`);
    const services = response.data;
    
    if (services.length > 0) {
      const service = services[0];
      
      let host, port;
      
      if (service.ServiceAddress === 'app2') {
        host = 'localhost';
        port = 3002;
      } else {
        host = service.ServiceAddress || service.Address;
        port = service.ServicePort;
      }
      
      const targetUrl = `http://${host}:${port}`;
      console.log(`Service ${serviceName} resolved to: ${targetUrl}`);
      return targetUrl;
    }
    throw new Error(`Service ${serviceName} not found`);
  } catch (error) {
    console.error('Error fetching service from Consul:', error);
    throw error;
  }
}

export default async function handler(req, res) {
  try {
    const { params } = req.query;
    
    if (!params || params.length === 0) {
      return res.status(400).json({ error: 'Service name required' });
    }
    
    const serviceName = params[0];
    const remainingPath = params.slice(1);
    
    console.log(`\n=== PROXY REQUEST ===`);
    console.log(`Service: ${serviceName}`);
    console.log(`Path parts:`, remainingPath);
    
    // Get service URL from Consul
    const serviceUrl = await getServiceFromConsul(serviceName);
    
    // Construct the target path
    let targetPath = remainingPath.length === 0 ? '/' : '/' + remainingPath.join('/');
    
    // Preserve query parameters
    if (req.url.includes('?')) {
      const queryPart = req.url.substring(req.url.indexOf('?'));
      targetPath += queryPart;
    }
    
    const fullUrl = serviceUrl + targetPath;
    console.log(`Full URL: ${fullUrl}`);
    
    // Use axios instead of proxy middleware for better control
    const response = await axios({
      method: req.method,
      url: fullUrl,
      headers: {
        ...req.headers,
        host: new URL(serviceUrl).host,
      },
      data: req.method !== 'GET' && req.method !== 'HEAD' ? req.body : undefined,
      responseType: 'text', // Always get as text first
      validateStatus: () => true,
    });
    
    let content = response.data;
    const contentType = response.headers['content-type'] || '';
    
    // Transform HTML content only
    if (contentType.includes('text/html') && typeof content === 'string') {
      console.log('Transforming HTML...');
      content = content
        .replace(/src="\/_next\//g, 'src="/app2/_next/')
        .replace(/href="\/_next\//g, 'href="/app2/_next/')
        .replace(/"buildManifest":"\/_next\//g, '"buildManifest":"/app2/_next/')
        .replace(/"ssgManifest":"\/_next\//g, '"ssgManifest":"/app2/_next/')
        .replace(/"\/_next\//g, '"/app2/_next/');
    }
    
    // Set response headers
    Object.entries(response.headers).forEach(([key, value]) => {
      if (!['content-encoding', 'transfer-encoding', 'connection', 'content-length'].includes(key.toLowerCase())) {
        res.setHeader(key, value);
      }
    });
    
    // Set proper content length
    if (typeof content === 'string') {
      res.setHeader('content-length', Buffer.byteLength(content, 'utf8'));
    }
    
    res.status(response.status).send(content);
    
  } catch (error) {
    console.error('Proxy error:', error.message);
    if (!res.headersSent) {
      res.status(500).json({ 
        error: 'Proxy error',
        message: error.message 
      });
    }
  }
}

export const config = {
  api: {
    bodyParser: false,
  },
};