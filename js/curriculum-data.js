// =========================================================================
// DỮ LIỆU CHƯƠNG TRÌNH KHOA HỌC LIÊN THÔNG LỚP 1–5 (4 ĐẢO VỆ TINH + BIỂN BÁO 3D)
// =========================================================================
export const ISLAND_DATA = {
    forest: {
        id: 'forest',
        shortName: 'SINH THÁI & THỰC VẬT',
        tag: 'Đảo 1 (Bắc): Sinh Thái & Thực Vật',
        badge: 'ĐẢO 1 • HƯỚNG BẮC • SINH THÁI & THỰC VẬT',
        arBadge: 'MẠCH 02 • SINH VẬT',
        arMeta: '9 YCCĐ · 5 Liên kết',
        title: 'Hệ Sinh Thái Rừng & Sự Sống Thực Vật',
        subtitle: 'Khám phá cấu tạo cây xanh, quang hợp và chuỗi thức ăn trong tự nhiên',
        headerGradient: 'linear-gradient(135deg, #059669 0%, #0d9488 100%)',
        tagColor: '#34d399',
        accentHex: '#34d399',
        mapColor: '#10b981',
        themeKey: 'Sinh vật (Thực vật, Động vật, Nấm, Vi khuẩn)',
        targetUrl: 'curriculum-content.html?theme=' + encodeURIComponent('Sinh vật (Thực vật, Động vật, Nấm, Vi khuẩn)') + '&section=section-network',
        position: { x: 0, y: 0, z: -28 },
        radius: 11.2,
        portalPos: { x: 0, y: 0.85, z: -24.5 },
        boardPos: { x: 0, y: 2.35, z: -27.2 },
        slides: [
            {
                badge: 'ĐẢO 1 • SINH THÁI & THỰC VẬT',
                title: 'Cấu Tạo, Nơi Sống & Quang Hợp Cây Xanh',
                body: 'Liên thông từ nhận biết rễ, thân, lá, hoa, quả (Lớp 1–2) lên chức năng quang hợp, nhu cầu sống và trao đổi chất (Lớp 3–4).',
                footer: "Nhấp 'Mở mục trên trang web ↗' hoặc bấm trực tiếp vào biển báo"
            },
            {
                badge: 'LIÊN THÔNG LỚP 4–5 • HỆ SINH THÁI',
                title: 'Sinh Sản Thực Vật & Bảo Vệ Rừng Bền Vững',
                body: 'Khám phá sự sinh sản của thực vật có hoa, vòng đời phát triển, chuỗi thức ăn và vai trò giữ đất điều hòa khí hậu của rừng.',
                footer: "Nhấp 'Mở mục trên trang web ↗' để xem sơ đồ YCCĐ chi tiết"
            }
        ],
        grades: [
            {
                grade: 'Lớp 1–2',
                topic: 'Nhận biết thực vật quanh em',
                text: 'Nhận biết các bộ phận bên ngoài của cây (rễ, thân, lá, hoa, quả) và nơi sống đa dạng của thực vật, động vật trong tự nhiên.'
            },
            {
                grade: 'Lớp 3',
                topic: 'Chức năng các bộ phận của cây',
                text: 'Tìm hiểu chức năng của rễ hút nước, thân vận chuyển nhựa và lá thực hiện quang hợp dưới ánh sáng mặt trời.'
            },
            {
                grade: 'Lớp 4',
                topic: 'Nhu cầu sống & Trao đổi chất',
                text: 'Nhu cầu sống thiết yếu của thực vật (nước, ánh sáng, không khí, chất khoáng) và sự trao đổi chất giữa cây với môi trường.'
            },
            {
                grade: 'Lớp 5',
                topic: 'Sinh sản & Bảo vệ rừng',
                text: 'Sự sinh sản của thực vật có hoa, vòng đời phát triển và vai trò của rừng trong việc giữ đất, điều hòa khí hậu.'
            }
        ],
        quiz: {
            question: 'Bộ phận nào của cây xanh đóng vai trò chính trong quá trình quang hợp tạo ra khí ô-xi?',
            options: [
                'Rễ cây nằm sâu dưới lòng đất',
                'Lá cây có chứa chất diệp lục khi đón ánh sáng mặt trời',
                'Vỏ thân cây gỗ già'
            ],
            correctIndex: 1,
            explanation: 'Chính xác! Chất diệp lục trong lá cây hấp thụ năng lượng ánh sáng mặt trời để tổng hợp chất hữu cơ và giải phóng khí ô-xi.'
        }
    },
    energy: {
        id: 'energy',
        shortName: 'NĂNG LƯỢNG & ĐỊA CHẤT',
        tag: 'Đảo 2 (Đông): Năng Lượng & Địa Chất',
        badge: 'ĐẢO 2 • HƯỚNG ĐÔNG • NĂNG LƯỢNG & ĐỊA CHẤT',
        arBadge: 'MẠCH 04 • NĂNG LƯỢNG',
        arMeta: '8 YCCĐ · 4 Liên kết',
        title: 'Năng Lượng Sạch, Khoáng Sản & Trái Đất',
        subtitle: 'Từ ánh sáng, gió, đất đá đến các nguồn năng lượng tái tạo bền vững',
        headerGradient: 'linear-gradient(135deg, #d97706 0%, #ea580c 100%)',
        tagColor: '#fbbf24',
        accentHex: '#fbbf24',
        mapColor: '#f59e0b',
        themeKey: 'Năng lượng',
        targetUrl: 'curriculum-content.html?theme=' + encodeURIComponent('Năng lượng') + '&section=section-network',
        position: { x: 28, y: 0, z: 0 },
        radius: 11.2,
        portalPos: { x: 24.5, y: 0.85, z: 0 },
        boardPos: { x: 27.2, y: 2.35, z: 0 },
        slides: [
            {
                badge: 'ĐẢO 2 • NĂNG LƯỢNG & ĐỊA CHẤT',
                title: 'Ánh Sáng, Nhiệt, Âm Thanh & Bề Mặt Trái Đất',
                body: 'Liên thông từ quan sát đất đá, Mặt Trời chiếu sáng sưởi ấm (Lớp 1–2) lên tính chất ánh sáng, truyền nhiệt, âm thanh và sức gió (Lớp 3–4).',
                footer: "Nhấp 'Mở mục trên trang web ↗' hoặc bấm trực tiếp vào biển báo"
            },
            {
                badge: 'LIÊN THÔNG LỚP 5 • NĂNG LƯỢNG XANH',
                title: 'Năng Lượng Mặt Trời, Gió & Tài Nguyên Khoáng Sản',
                body: 'Khai thác năng lượng tái tạo từ gió, mặt trời, nước chảy; sử dụng tiết kiệm điện, chất đốt và bảo vệ tài nguyên thiên nhiên.',
                footer: "Nhấp 'Mở mục trên trang web ↗' để xem sơ đồ YCCĐ chi tiết"
            }
        ],
        grades: [
            {
                grade: 'Lớp 1–2',
                topic: 'Đất đá & Mặt Trời',
                text: 'Quan sát đất, đá, cát sỏi; nhận biết mặt trời chiếu sáng và sưởi ấm cho Trái Đất mỗi ngày.'
            },
            {
                grade: 'Lớp 3',
                topic: 'Bề mặt Trái Đất & Sức gió',
                text: 'Khám phá bề mặt Trái Đất (lục địa, đồi núi, cao nguyên) và ứng dụng sức gió, sức nước trong đời sống.'
            },
            {
                grade: 'Lớp 4',
                topic: 'Ánh sáng, Nhiệt & Âm thanh',
                text: 'Tính chất của ánh sáng, sự truyền nhiệt, âm thanh và vai trò của các nguồn năng lượng tự nhiên.'
            },
            {
                grade: 'Lớp 5',
                topic: 'Năng lượng tái tạo bền vững',
                text: 'Năng lượng mặt trời, năng lượng gió, năng lượng nước chảy và cách sử dụng tiết kiệm, bảo vệ tài nguyên khoáng sản.'
            }
        ],
        quiz: {
            question: 'Nguồn năng lượng nào sau đây là năng lượng tái tạo, thân thiện với môi trường?',
            options: [
                'Năng lượng gió và năng lượng mặt trời',
                'Than đá khai thác dưới lòng đất',
                'Xăng dầu hóa thạch'
            ],
            correctIndex: 0,
            explanation: 'Tuyệt vời! Năng lượng gió và ánh sáng mặt trời luôn được tự nhiên bổ sung liên tục và không gây ô nhiễm không khí.'
        }
    },
    water: {
        id: 'water',
        shortName: 'NGUỒN NƯỚC & ĐẠI DƯƠNG',
        tag: 'Đảo 3 (Nam): Nguồn Nước & Đại Dương',
        badge: 'ĐẢO 3 • HƯỚNG NAM • NGUỒN NƯỚC & ĐẠI DƯƠNG',
        arBadge: 'MẠCH 03 • CHẤT & BIẾN ĐỔI',
        arMeta: '8 YCCĐ · 4 Liên kết',
        title: 'Vòng Tuần Hoàn Của Nước & Hệ Sinh Thái Biển',
        subtitle: 'Hành trình giọt nước từ đại dương lên mây và bảo vệ nguồn nước sạch',
        headerGradient: 'linear-gradient(135deg, #0284c7 0%, #0891b2 100%)',
        tagColor: '#38bdf8',
        accentHex: '#38bdf8',
        mapColor: '#0284c7',
        themeKey: 'Chất',
        targetUrl: 'curriculum-content.html?theme=' + encodeURIComponent('Chất') + '&section=section-network',
        position: { x: 0, y: 0, z: 28 },
        radius: 11.2,
        portalPos: { x: 0, y: 0.85, z: 24.5 },
        boardPos: { x: 0, y: 2.35, z: 27.2 },
        slides: [
            {
                badge: 'ĐẢO 3 • NGUỒN NƯỚC & ĐẠI DƯƠNG',
                title: 'Nước, Không Khí & Vòng Tuần Hoàn Tự Nhiên',
                body: 'Liên thông từ hiện tượng ao, hồ, sông, biển (Lớp 1–2) lên thí nghiệm ba thể của nước, sự bay hơi, ngưng tụ và vòng tuần hoàn (Lớp 4).',
                footer: "Nhấp 'Mở mục trên trang web ↗' hoặc bấm trực tiếp vào biển báo"
            },
            {
                badge: 'LIÊN THÔNG LỚP 5 • BẢO VỆ NGUỒN NƯỚC',
                title: 'Xử Lý Nước Sạch, Hỗn Hợp & Môi Trường Biển Đảo',
                body: 'Tìm hiểu nguyên nhân gây ô nhiễm nguồn nước, phương pháp lọc nước sạch và hành động thiết thực bảo vệ đại dương.',
                footer: "Nhấp 'Mở mục trên trang web ↗' để xem sơ đồ YCCĐ chi tiết"
            }
        ],
        grades: [
            {
                grade: 'Lớp 1–2',
                topic: 'Nước quanh em',
                text: 'Nhận biết ao, hồ, sông, suối, biển cả và ích lợi của nước đối với con người, loài vật, cây cối.'
            },
            {
                grade: 'Lớp 3',
                topic: 'Nước ngọt & Nước mặn',
                text: 'Phân biệt nguồn nước ngọt và nước mặn; sự đa dạng của sinh vật sống dưới nước.'
            },
            {
                grade: 'Lớp 4',
                topic: 'Ba thể & Vòng tuần hoàn',
                text: 'Ba thể của nước (rắn, lỏng, khí), sự bay hơi, ngưng tụ và vòng tuần hoàn kỳ diệu của nước trong tự nhiên.'
            },
            {
                grade: 'Lớp 5',
                topic: 'Bảo vệ nguồn nước sạch',
                text: 'Nguyên nhân gây ô nhiễm nguồn nước, xử lý nước sạch và hành động bảo vệ môi trường biển đảo.'
            }
        ],
        quiz: {
            question: 'Trong vòng tuần hoàn của nước, hơi nước bay lên cao gặp lạnh sẽ xảy ra hiện tượng gì?',
            options: [
                'Đóng băng ngay lập tức thành tảng đá lớn',
                'Ngưng tụ thành những hạt nước nhỏ li ti tạo nên các đám mây',
                'Biến mất hoàn toàn khỏi bầu khí quyển'
            ],
            correctIndex: 1,
            explanation: 'Đúng rồi! Hơi nước gặp lạnh ngưng tụ thành các hạt nước nhỏ li ti hợp lại thành mây, sau đó rơi xuống tạo thành mưa.'
        }
    },
    sky: {
        id: 'sky',
        shortName: 'BẦU TRỜI & KHÍ HẬU',
        tag: 'Đảo 4 (Tây): Bầu Trời & Khí Hậu',
        badge: 'ĐẢO 4 • HƯỚNG TÂY • BẦU TRỜI & KHÍ HẬU',
        arBadge: 'MẠCH 05 • MÔI TRƯỜNG',
        arMeta: '9 YCCĐ · 5 Liên kết',
        title: 'Bầu Trời, Thời Tiết & Các Hiện Tượng Vật Lý',
        subtitle: 'Quan sát mây, gió, không khí và chuyển động của Trái Đất quanh Mặt Trời',
        headerGradient: 'linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)',
        tagColor: '#a78bfa',
        accentHex: '#a78bfa',
        mapColor: '#6366f1',
        themeKey: 'Môi trường (Trái Đất & Bầu trời, Sinh vật & MT)',
        targetUrl: 'curriculum-content.html?theme=' + encodeURIComponent('Môi trường (Trái Đất & Bầu trời, Sinh vật & MT)') + '&section=section-network',
        position: { x: -28, y: 0, z: 0 },
        radius: 11.2,
        portalPos: { x: -24.5, y: 0.85, z: 0 },
        boardPos: { x: -27.2, y: 2.35, z: 0 },
        slides: [
            {
                badge: 'ĐẢO 4 • BẦU TRỜI & KHÍ HẬU',
                title: 'Ngày Đêm, Mùa, Đới Khí Hậu & Bầu Khí Quyển',
                body: 'Liên thông từ thời tiết, các mùa và bầu trời ngày – đêm (Lớp 1–2) lên tự quay của Trái Đất, đới khí hậu, không khí và gió (Lớp 3–4).',
                footer: "Nhấp 'Mở mục trên trang web ↗' hoặc bấm trực tiếp vào biển báo"
            },
            {
                badge: 'LIÊN THÔNG LỚP 5 • TRÁI ĐẤT & MÔI TRƯỜNG',
                title: 'Biến Đổi Khí Quyển, Phòng Chống Thiên Tai & Bảo Vệ Trái Đất',
                body: 'Tìm hiểu tác động của con người lên môi trường không khí, biến đổi chất và kỹ năng ứng phó bão lũ an toàn.',
                footer: "Nhấp 'Mở mục trên trang web ↗' để xem sơ đồ YCCĐ chi tiết"
            }
        ],
        grades: [
            {
                grade: 'Lớp 1–2',
                topic: 'Thời tiết hằng ngày',
                text: 'Nhận biết các hiện tượng thời tiết hằng ngày: nắng, mưa, gió, mây và trang phục phù hợp theo mùa.'
            },
            {
                grade: 'Lớp 3',
                topic: 'Bốn mùa & Ngày đêm',
                text: 'Các đới khí hậu, bốn mùa Xuân – Hạ – Thu – Đông và chuyển động tự quay quanh trục của Trái Đất tạo ngày và đêm.'
            },
            {
                grade: 'Lớp 4',
                topic: 'Không khí & Gió',
                text: 'Thành phần của không khí (ô-xi, ni-tơ, khí các-bô-níc), tính chất của không khí và nguyên nhân gây ra gió.'
            },
            {
                grade: 'Lớp 5',
                topic: 'Biến đổi chất & Khí quyển',
                text: 'Sự biến đổi hóa học – vật lý của chất, phòng chống thiên tai bão lũ và bảo vệ bầu khí quyển Trái Đất.'
            }
        ],
        quiz: {
            question: 'Nguyên nhân chính tạo ra gió trong tự nhiên là gì?',
            options: [
                'Do cây cối rung chuyển tạo ra gió',
                'Do sự chênh lệch nhiệt độ làm không khí nóng bốc lên cao và không khí lạnh tràn tới thay thế',
                'Do nước biển dâng lên hạ xuống'
            ],
            correctIndex: 1,
            explanation: 'Chính xác! Không khí chuyển động từ nơi lạnh (khí áp cao) đến nơi nóng (khí áp thấp) tạo thành gió.'
        }
    }
};

