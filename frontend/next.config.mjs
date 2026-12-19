const nextConfig={
  poweredByHeader:false,
  async rewrites(){
    const backend=(process.env.BACKEND_URL||'http://127.0.0.1:4000').replace(/\/$/,'');
    const paths=[
      '/api/bootstrap',
      '/api/config',
      '/api/health/mongodb',
      '/api/demo',
      '/api/workspace',
      '/api/profile',
      '/api/employees/:id',
      '/api/uploads',
      '/api/uploads/:id',
      '/api/notifications/read',
      '/api/notifications',
      '/api/credentials/change-password',
      '/api/credentials/forgot-password',
      '/api/credentials/reset-password',
      '/api/credentials/send-welcome',
      '/api/credentials',
    ];
    const resources=['employees','requests','jobs','announcements','reviews','compliance','compensation','memberships','audit'];
    for(const resource of resources){
      paths.push(`/api/${resource}`);
      if(resource!=='employees') paths.push(`/api/${resource}/:id`);
    }
    return {beforeFiles:paths.map(path=>({source:path,destination:`${backend}${path}`}))};
  },
  async headers(){
    const headers=[
      {key:'X-Content-Type-Options',value:'nosniff'},
      {key:'X-Frame-Options',value:'DENY'},
      {key:'Referrer-Policy',value:'strict-origin-when-cross-origin'},
      {key:'Permissions-Policy',value:'camera=(self), microphone=(), geolocation=()'},
      {key:'Content-Security-Policy',value:"frame-ancestors 'none'; object-src 'none'; base-uri 'self'"},
      {key:'X-DNS-Prefetch-Control',value:'off'},
    ];
    if(process.env.NODE_ENV==='production') headers.push({key:'Strict-Transport-Security',value:'max-age=31536000'});
    return [{source:'/:path*',headers}];
  },
};
export default nextConfig;
