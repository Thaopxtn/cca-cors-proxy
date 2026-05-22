export default async function handler(req, res) {
  // Xử lý CORS Preflight (OPTIONS)
  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', req.headers['access-control-request-headers'] || '*');
    res.setHeader('Access-Control-Max-Age', '86400');
    return res.status(200).end();
  }

  // Lấy URL đích từ query parameter 'url'
  const targetUrl = req.query.url;

  if (!targetUrl) {
    return res.status(400).send('Thiếu tham số url. Ví dụ: /api?url=http://...');
  }

  try {
    // Gọi tới NVR với các header từ request gốc (bao gồm header Authorization)
    const fetchResponse = await fetch(targetUrl, {
      method: req.method,
      headers: {
        'Authorization': req.headers.authorization || '',
        'Accept': req.headers.accept || '*/*'
      }
    });

    // Xử lý response trả về
    const buffer = await fetchResponse.arrayBuffer();
    
    // Gắn các Header CORS
    res.setHeader('Access-Control-Allow-Origin', '*');
    
    // QUAN TRỌNG: Expose header WWW-Authenticate cho Digest Auth của Flutter Web
    if (fetchResponse.headers.has('www-authenticate')) {
      res.setHeader('WWW-Authenticate', fetchResponse.headers.get('www-authenticate'));
      res.setHeader('Access-Control-Expose-Headers', 'WWW-Authenticate');
    }

    // Gắn đúng HTTP Status Code và Content-Type từ NVR trả về
    res.status(fetchResponse.status);
    res.setHeader('Content-Type', fetchResponse.headers.get('content-type') || 'application/octet-stream');
    
    // Trả data ảnh về cho Web
    return res.send(Buffer.from(buffer));
  } catch (error) {
    return res.status(502).send('Lỗi kết nối tới NVR qua Vercel Proxy: ' + error.message);
  }
}
