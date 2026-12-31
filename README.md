# Our Little Countdown 2027 ♥

**Our Little Countdown 2027** คือเว็บแอปพลิเคชัน 3D Multiplayer แบบเรียลไทม์สำหรับคู่รัก (จำกัดห้องละ 2 คน) เพื่อใช้เวลาในคืนส่งท้ายปีเก่าต้อนรับปีใหม่ **2026 → 2027** ร่วมกันในโลกฤดูหนาวสุดอบอุ่น แม้จะอยู่คนละสถานที่

พัฒนาด้วย **React 19, TypeScript, Vite 6, Three.js, Tailwind CSS v4 และ Supabase Realtime**

---

## ฟีเจอร์หลัก (Features)

- **ฉากดินแดนฤดูหนาว 3 มิติ (Three.js)**: ลานหิมะยามค่ำคืน ต้นสนปกคลุมด้วยหิมะ สายไฟประดับอบอุ่น หิมะโปรยปรายต่อเนื่อง ป้ายไฟประดับยักษ์ **2026 → 2027** และป้ายไม้เหนือตัวเลข (`"Our Little World ♥"`) ที่คลิกพิมพ์เปลี่ยนข้อความร่วมกันได้แบบเรียลไทม์
- **2 ตัวละครตุ๊กตานุ่มฟู**: กระต่ายน้อยสีขาว (🐰) และแมวน้อยสีดำ (🐱) นั่งหันหน้าออกหาหน้าจอพร้อมแอนิเมชันครบทุกกิจกรรม
- **ระบบห้องส่วนตัว 2 คนแบบเรียลไทม์**: สร้างห้องพร้อมรหัส 6 หลัก ลิงก์คำเชิญ (`?room=XXXXXX`) จำกัดสูงสุด 2 คนต่อห้อง และเชื่อมต่อกลับเข้าห้องเดิมอัตโนมัติเมื่อรีเฟรชหน้าเว็บ
- **นับถอยหลังสู่ปี 2027 & การ์ดคำอวยพรที่ปรับแต่งเองได้**:
  - เป้าหมายเวลาจริง: `1 มกราคม 2027 เวลา 00:00:00 (Asia/Bangkok, UTC+7)`
  - เมื่อถึงเวลา `00:00:00` ป้ายไฟเปลี่ยนเป็น **2027** พร้อมจุดพลุหลากสีทั่วท้องฟ้า และแสดงการ์ดคำอวยพรปีใหม่ที่คู่รักสามารถตั้งค่าหัวข้อและข้อความในใจเองได้ (ทั้งล่วงหน้าผ่านเมนู `⚙️ ตั้งค่า` หรือกดปุ่มดินสอแก้ไขบนการ์ดโดยตรง)
  - มี **Developer Test Mode** สำหรับจำลองนับถอยหลัง 10 วินาทีสู่ปี 2027
- **กิจกรรมคู่ & ท่าทางตัวละคร**: นั่งผิงไฟ, ปิ้งมาร์ชเมลโลว์เปลี่ยนสีตามความสุก, ตกปลาน้ำแข็ง, ส่งและแกะกล่องของขวัญ, บอลลูนข้อความ, ห้องแชท, กอดกันแบบซิงค์พร้อมกัน, จับมือ และถ่ายรูปโพลารอยด์คู่ดาวน์โหลดเป็นไฟล์ PNG
- **รองรับทุกอุปกรณ์ (Desktop / Mobile / iPad)**: บนมือถือและ iPad ซ่อนปุ่มเดินทั้งหมดให้หน้าจอสะอาดตา เดินได้ด้วยการแตะหรือลากนิ้วบนพื้นหิมะ

---

## 1. การรันและทดสอบในเครื่อง (Local Development)

```bash
# 1. ติดตั้งแพ็กเกจ
npm install

# 2. (ทางเลือก) คัดลอกไฟล์ Environment Variables สำหรับเชื่อมต่อ Supabase
cp .env.example .env

# 3. รันเซิร์ฟเวอร์พัฒนา (http://localhost:5173)
npm run dev

# 4. ทดสอบสร้าง Production Build (ผลลัพธ์อยู่ในโฟลเดอร์ dist/)
npm run build
```

> **การทำงานเมื่อยังไม่ได้ตั้งค่า Supabase**: แอปจะยังคงเปิดและทำงานได้ตามปกติใน **โหมดทดสอบในเบราว์เซอร์เดียวกัน (Same-Browser Preview Mode)** ซึ่งสามารถเปิด 2 แท็บในเครื่องเดียวกันเพื่อทดสอบระบบได้ทันที และเมื่อตั้งค่า `VITE_SUPABASE_URL` กับ `VITE_SUPABASE_ANON_KEY` แล้ว แอปจะสลับเข้าสู่โหมด **Supabase Realtime (เล่นข้ามอุปกรณ์ / คนละเครื่องได้จริง)** โดยอัตโนมัติ

---

## 2. การตั้งค่าฐานข้อมูล Supabase (Supabase Setup & SQL Migration)

เพื่อให้ผู้เล่น 2 คนเข้าห้องเดียวกันจากคนละอุปกรณ์ (เช่น มือถือคนละเครื่อง หรือคอมพิวเตอร์คนละที่) ได้แบบเรียลไทม์:

1. สร้างโปรเจกต์ใหม่ (ฟรี) ที่ [https://supabase.com](https://supabase.com)
2. ในหน้า Supabase Dashboard ไปที่เมนู **SQL Editor** → กด **New query**
3. เปิดไฟล์ [`supabase/migrations/20261231000000_our_little_countdown.sql`](./supabase/migrations/20261231000000_our_little_countdown.sql) คัดลอกคำสั่ง SQL ทั้งหมดไปวางใน SQL Editor แล้วกด **Run**
   - สคริปต์นี้จะสร้างตาราง `rooms`, `room_players`, `room_messages`
   - สร้าง Trigger และฟังก์ชัน RPC `join_or_reconnect_room` จำกัดจำนวนผู้เล่นไม่เกิน 2 คนต่อห้อง
   - ตั้งค่า Row Level Security (RLS) และเปิดใช้งาน `supabase_realtime` publication
4. ไปที่เมนู **Project Settings → API** แล้วคัดลอกค่า 2 ค่านี้เก็บไว้สำหรับใส่ใน `.env` หรือบน Vercel:
   - **Project URL** → ใช้เป็นค่า `VITE_SUPABASE_URL`
   - **Project API Keys (`anon` `public`)** → ใช้เป็นค่า `VITE_SUPABASE_ANON_KEY` *(ห้ามใช้ `service_role` key ในฝั่ง Frontend เด็ดขาด)*

---

## 3. ขั้นตอนอัปโหลดโปรเจกต์ขึ้น GitHub

1. สร้าง Repository ใหม่บน GitHub (แบบไม่ต้องติ๊กสร้าง README ซ้ำ)
2. รันคำสั่งต่อไปนี้ในโฟลเดอร์โปรเจกต์ `/Users/zero/Desktop/Developer/hny`:

```bash
git init
git add .
git status
git commit -m "Initial commit: Our Little Countdown 2027"
git branch -M main
git remote add origin https://github.com/<YOUR_GITHUB_USERNAME>/<YOUR_REPO_NAME>.git
git push -u origin main
```

*(ตรวจสอบจาก `git status` ก่อน commit ว่าไม่มีไฟล์ `.env`, `node_modules` หรือ `dist` ติดไปด้วย ซึ่ง `.gitignore` ได้ป้องกันไว้ให้เรียบร้อยแล้ว)*

---

## 4. ขั้นตอน Deploy บน Vercel

1. เข้าไปที่ [https://vercel.com](https://vercel.com) → กด **Add New... → Project**
2. เลือก Import Repository จาก GitHub ที่เพิ่ง Push ขึ้นไป
3. ตรวจสอบค่า **Build & Output Settings** (Vercel จะอ่านค่าจาก `vercel.json` ให้อัตโนมัติ):
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
   - **Install Command**: `npm install`
4. เปิดหัวข้อ **Environment Variables** แล้วเพิ่มตัวแปรทั้ง 2 ตัว (เลือกใช้กับ Production, Preview และ Development):

| Name | Value |
| :--- | :--- |
| `VITE_SUPABASE_URL` | `https://<your-project-ref>.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | `<your-supabase-anon-public-key>` |

5. กด **Deploy** รอประมาณ 30–60 วินาที เมื่อเสร็จแล้วสามารถนำ URL ที่ได้จาก Vercel สร้างห้องแล้วกด **"คัดลอกลิงก์ชวนแฟน"** ส่งให้อีกคนเปิดจากมือถือ iPad หรือคอมพิวเตอร์เครื่องไหนก็ได้ทันทีครับ
