-- (Tùy chọn) Chạy script này trong Supabase SQL Editor nếu bạn muốn lưu thực đơn vào bảng Postgres `dishes`.
-- Nếu chưa chạy script này, server vẫn tự động lưu thực đơn bền vững trong Supabase Storage (bucket `menu-data`)
-- và lưu ảnh món ăn trong bucket công khai `dish-images`.

CREATE TABLE IF NOT EXISTS public.dishes (
    id TEXT PRIMARY KEY,
    cat TEXT NOT NULL CHECK (cat IN ('main', 'salad', 'breakfast', 'drink', 'snack')),
    name TEXT NOT NULL,
    price INTEGER NOT NULL DEFAULT 0 CHECK (price >= 0 AND price <= 10000000),
    cals INTEGER NOT NULL CHECK (cals >= 0 AND cals <= 5000),
    p NUMERIC(6, 1) NOT NULL DEFAULT 0 CHECK (p >= 0 AND p <= 500),
    c NUMERIC(6, 1) NOT NULL DEFAULT 0 CHECK (c >= 0 AND c <= 500),
    f NUMERIC(6, 1) NOT NULL DEFAULT 0 CHECK (f >= 0 AND f <= 500),
    veg BOOLEAN NOT NULL DEFAULT FALSE,
    img TEXT NOT NULL DEFAULT '',
    emoji TEXT NOT NULL DEFAULT '',
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Nếu bạn đã tạo bảng `dishes` trước đó (chưa có cột `price`), dòng sau sẽ tự bổ sung:
ALTER TABLE public.dishes ADD COLUMN IF NOT EXISTS price INTEGER NOT NULL DEFAULT 0;

-- Bật RLS (server dùng SUPABASE_SECRET_KEY nên vẫn toàn quyền đọc/ghi; trình duyệt không truy cập trực tiếp)
ALTER TABLE public.dishes ENABLE ROW LEVEL SECURITY;
