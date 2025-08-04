// pages/index.js
import Link from 'next/link';

export default function Home() {
  return (
    <div style={{ padding: '20px', fontFamily: 'Arial, sans-serif' }}>
      <h1>Consul Proxy App</h1>
      <p>Main page running on localhost:3005</p>
      
      <div style={{ marginTop: '20px' }}>
        <h2>Available Services:</h2>
        <ul>
          <li>
            <Link href="/app2" style={{ color: 'blue', textDecoration: 'underline' }}>
              App2 Service (localhost:3005/app2)
            </Link>
          </li>
        </ul>
      </div>
      
      <div style={{ marginTop: '30px', padding: '15px', backgroundColor: '#f0f0f0', borderRadius: '5px' }}>
        <h3>How it works:</h3>
        <p>• Main app runs on localhost:3005</p>
        <p>• /app2 route automatically proxies to your registered Consul service</p>
        <p>• Service discovery happens automatically via Consul API</p>
        <p>• All functionality of app2 is preserved as-is</p>
      </div>
    </div>
  );
}