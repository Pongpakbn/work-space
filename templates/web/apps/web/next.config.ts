import type { NextConfig } from 'next';

export default {
  poweredByHeader: false,
  transpilePackages: ['@app/ui'],
  headers: async () => [
    {
      source: '/:path*',
      headers: [
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'same-origin' },
        // ห้ามเว็บอื่นเอาหน้าเราไปซ้อนเพื่อหลอกให้กดปุ่ม
        { key: 'Content-Security-Policy', value: "frame-ancestors 'none'" },
      ],
    },
  ],
} satisfies NextConfig;
