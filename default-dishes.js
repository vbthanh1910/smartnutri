// Danh sách món ăn mặc định của SmartNutri Eats (giá trị dinh dưỡng ước tính cho 1 phần).
// Giữ nguyên các mã id cũ ('1', 'm01', ...) để lịch sử đơn hàng và gợi ý món không bị ảnh hưởng.
const CATEGORIES = ['main', 'salad', 'breakfast', 'drink', 'snack'];

const DEFAULT_DISHES = [
    // Món chính
    { id: '1',   cat: 'main', img: 'images/gao-lut-uc-ga.jpg', name: 'Cơm Gạo Lứt Ức Gà Áp Chảo',        cals: 450, p: 38, c: 45, f: 8,  veg: false },
    { id: '3',   cat: 'main', img: 'images/ca-hoi-nuong-mang-tay.jpg', name: 'Cá Hồi Nướng Măng Tây',            cals: 520, p: 35, c: 30, f: 22, veg: false },
    { id: 'm01', cat: 'main', img: 'images/bun-gao-lut-bo-xao-sa.jpg', name: 'Bún Gạo Lứt Bò Xào Sả',             cals: 480, p: 32, c: 52, f: 14, veg: false },
    { id: 'm02', cat: 'main', img: 'images/com-gao-lut-suon-nuong.jpg', name: 'Cơm Gạo Lứt Sườn Nướng Ít Béo',     cals: 540, p: 34, c: 58, f: 16, veg: false },
    { id: 'm03', cat: 'main', img: 'images/pho-ga.jpg', name: 'Phở Gà Ít Bánh',                    cals: 390, p: 30, c: 42, f: 9,  veg: false },
    { id: 'm04', cat: 'main', img: 'images/com-gao-lut-dau-hu-sot-nam.jpg', name: 'Cơm Gạo Lứt Đậu Hũ Sốt Nấm',        cals: 410, p: 22, c: 55, f: 12, veg: true },
    { id: 'm05', cat: 'main', img: 'images/tom-hap-bi-ngoi-va-khoai-lang.jpg', name: 'Tôm Hấp Bí Ngòi & Khoai Lang',      cals: 360, p: 30, c: 38, f: 7,  veg: false },
    { id: 'm06', cat: 'main', img: 'images/uc-ga-teriyaki-khoai-tay-nghien.jpg', name: 'Ức Gà Teriyaki Khoai Tây Nghiền',   cals: 500, p: 40, c: 52, f: 12, veg: false },
    { id: 'm07', cat: 'main', img: 'images/ca-basa-ap-chao-rau-cu-hap.jpg', name: 'Cá Basa Áp Chảo Rau Củ Hấp',        cals: 340, p: 28, c: 25, f: 13, veg: false },
    { id: 'm08', cat: 'main', img: 'images/mi-soba-ga-rau-cu.jpg', name: 'Mì Soba Gà Rau Củ',                 cals: 470, p: 33, c: 55, f: 10, veg: false },
    // Salad & Rau
    { id: '2',   cat: 'salad', img: 'images/salad-bo-my-dau-giam.jpg', name: 'Salad Bò Mỹ Sốt Dầu Giấm',         cals: 380, p: 32, c: 18, f: 14, veg: false },
    { id: 's01', cat: 'salad', img: 'images/salad-uc-ga-quinoa.jpg', name: 'Salad Ức Gà Quinoa',                cals: 360, p: 34, c: 30, f: 10, veg: false },
    { id: 's02', cat: 'salad', img: 'images/salad-tom-bo.jpg', name: 'Salad Tôm Bơ',                      cals: 330, p: 24, c: 16, f: 19, veg: false },
    { id: 's03', cat: 'salad', img: 'images/salad-rau-cu-hat-chia.jpg', name: 'Salad Rau Củ Hạt Chia',             cals: 220, p: 8,  c: 28, f: 9,  veg: true },
    { id: 's04', cat: 'salad', img: 'images/salad-ca-ngu-trung.jpg', name: 'Salad Cá Ngừ Trứng',                cals: 310, p: 30, c: 12, f: 16, veg: false },
    { id: 's05', cat: 'salad', img: 'images/goi-cuon-tom-thit.jpg', name: 'Gỏi Cuốn Tôm Thịt (4 cuốn)',        cals: 280, p: 20, c: 40, f: 4,  veg: false },
    // Bữa sáng
    { id: 'b01', cat: 'breakfast', img: 'images/yen-mach-sua-hanh-nhan-trai-cay.jpg', name: 'Yến Mạch Sữa Hạnh Nhân Trái Cây',     cals: 320, p: 11, c: 48, f: 9,  veg: true },
    { id: 'b02', cat: 'breakfast', img: 'images/trung-op-la-banh-mi-nguyen-cam-bo.jpg', name: 'Trứng Ốp La Bánh Mì Nguyên Cám Bơ',   cals: 380, p: 18, c: 34, f: 18, veg: true },
    { id: 'b03', cat: 'breakfast', img: 'images/sandwich-uc-ga-rau-cu.jpg', name: 'Sandwich Ức Gà Rau Củ',               cals: 350, p: 28, c: 36, f: 9,  veg: false },
    { id: 'b04', cat: 'breakfast', img: 'images/banh-mi-den-trung-ca-hoi-hun-khoi.jpg', name: 'Bánh Mì Đen Trứng Cá Hồi Hun Khói',   cals: 340, p: 22, c: 30, f: 14, veg: false },
    { id: 'b05', cat: 'breakfast', img: 'images/sua-chua-hy-lap-granola-mat-ong.jpg', name: 'Sữa Chua Hy Lạp Granola Mật Ong',     cals: 290, p: 17, c: 36, f: 8,  veg: true },
    // Đồ uống
    { id: '4',   cat: 'drink', img: 'images/sinh-to-bo-yen-mach-protein.jpg', name: 'Sinh Tố Bơ Yến Mạch Protein',          cals: 280, p: 15, c: 35, f: 9,  veg: true },
    { id: 'd01', cat: 'drink', img: 'images/sinh-to-chuoi-bo-dau-phong.jpg', name: 'Sinh Tố Chuối Bơ Đậu Phộng',           cals: 310, p: 12, c: 38, f: 13, veg: true },
    { id: 'd02', cat: 'drink', img: 'images/nuoc-ep-can-tay-tao.jpg', name: 'Nước Ép Cần Tây Táo',                  cals: 110, p: 2,  c: 26, f: 0,  veg: true },
    { id: 'd03', cat: 'drink', img: 'images/matcha-latte-sua-hat.jpg', name: 'Matcha Latte Sữa Hạt',                 cals: 120, p: 4,  c: 16, f: 4,  veg: true },
    { id: 'd04', cat: 'drink', img: 'images/sinh-to-dau-protein.jpg', name: 'Sinh Tố Dâu Protein',                  cals: 240, p: 25, c: 22, f: 5,  veg: false },
    // Ăn nhẹ
    { id: 'n01', cat: 'snack', img: 'images/hat-hon-hop-khong-muoi.jpg', name: 'Hạt Hỗn Hợp Không Muối (30g)',          cals: 180, p: 6,  c: 7,  f: 15, veg: true },
    { id: 'n02', cat: 'snack', img: 'images/chuoi-nuong-mat-ong-yen-mach.jpg', name: 'Chuối Nướng Mật Ong Yến Mạch',          cals: 200, p: 4,  c: 40, f: 4,  veg: true },
    { id: 'n03', cat: 'snack', img: 'images/protein-bar-yen-mach.jpg', name: 'Protein Bar Yến Mạch',                  cals: 220, p: 15, c: 22, f: 8,  veg: false },
    { id: 'n04', cat: 'snack', img: 'images/trung-luoc.jpg', name: 'Trứng Luộc (2 quả)',                    cals: 140, p: 12, c: 1,  f: 10, veg: true },
    { id: 'n05', cat: 'snack', img: 'images/sua-chua-trai-cay-tuoi.jpg', name: 'Sữa Chua Trái Cây Tươi',                cals: 150, p: 7,  c: 24, f: 3,  veg: true }
];

module.exports = { CATEGORIES, DEFAULT_DISHES };
