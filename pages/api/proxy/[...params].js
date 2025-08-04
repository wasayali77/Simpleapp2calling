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
      
      // Check if ServiceAddress is "app2" (container name), use localhost instead
      // Since container is mapped to localhost:3002
      let host, port;
      
      if (service.ServiceAddress === 'app2') {
        // Container is mapped to host, use localhost and mapped port
        host = 'localhost';
        port = 3002; // Your docker mapping port
      } else {
        // Use service address as is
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

// Create proxy middleware
const createProxy = (target, serviceName) => {
  return createProxyMiddleware({
    target,
    changeOrigin: true,
    // No pathRewrite needed since we're setting req.url directly
    onProxyReq: (proxyReq, req, res) => {
      // Log requests for debugging
      console.log(`→ Proxying ${req.method} ${req.url} to ${target}${proxyReq.path}`);
    },
    onProxyRes: (proxyRes, req, res) => {
      // Log successful proxy responses
      console.log(`← Response: ${proxyRes.statusCode} for ${req.url}`);
    },
    onError: (err, req, res) => {
      console.error('Proxy error:', err.message);
      if (!res.headersSent) {
        res.status(500).json({ error: 'Proxy error occurred', message: err.message });
      }
    },
  });
};

export default async function handler(req, res) {
  try {
    // Extract service name from URL
    const { params } = req.query;
    
    if (!params || params.length === 0) {
      return res.status(400).json({ error: 'Service name required' });
    }
    
    const serviceName = params[0]; // First parameter is service name
    const remainingPath = params.slice(1).join('/'); // Rest is the path
    
    console.log(`\n=== PROXY REQUEST ===`);
    console.log(`Original URL: ${req.url}`);
    console.log(`Service: ${serviceName}`);
    console.log(`Remaining Path: ${remainingPath ? '/' + remainingPath : '/'}`);
    console.log(`Method: ${req.method}`);
    
    // Get service URL from Consul
    const serviceUrl = await getServiceFromConsul(serviceName);
    
    console.log(`Target: ${serviceUrl}`);
    
    // Set the correct path for proxy
    const targetPath = remainingPath ? `/${remainingPath}` : '/';
    req.url = targetPath;
    
    console.log(`Final proxy path: ${targetPath}`);
    
    // Create and run proxy
    const proxy = createProxy(serviceUrl, serviceName);
    
    return new Promise((resolve, reject) => {
      proxy(req, res, (result) => {
        if (result instanceof Error) {
          console.error('Proxy promise error:', result);
          reject(result);
        } else {
          resolve(result);
        }
      });
    });
  } catch (error) {
    console.error('Service discovery error:', error);
    res.status(500).json({ 
      error: 'Service not available',
      message: error.message 
    });
  }
}

export const config = {
  api: {
    bodyParser: false,
    externalResolver: true,
  },
}