# กติกาของโปรเจคนี้

- ก่อนทำหรือแก้หน้าจอ อ่าน `DESIGN.md`
- คอมโพเนนต์ ไอคอน สี และฟอนต์เป็นโค้ดของโปรเจคนี้ใน `packages/ui` ใช้ของที่มีก่อน ถ้าขาดให้เพิ่มที่นั่น พร้อมเทสต์ แล้ว export ใน `packages/ui/src/index.ts`
- เพิ่ม token ใน `tokens.css` แล้วต้องเพิ่มชื่อใน `packages/ui/src/lib/token-names.ts` ด้วย ไม่งั้น class อาจหายเงียบ ๆ
- ส่งงานต้องผ่าน `pnpm check`
