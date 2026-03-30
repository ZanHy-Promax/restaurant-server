const buffetPackages = [
  {
    id: 1,
    name: "Buffet Cơ Bản",
    description: "Ăn thoải mái tất cả món ăn",
    price: 299000,
    icon: "fas fa-utensils",
    color: "primary",
    features: [
      "Tất cả món ăn trong menu",
      "Nước uống miễn phí",
      "Thời gian không giới hạn",
      "Phục vụ tận bàn"
    ],
    popular: false
  },
  {
    id: 2,
    name: "Buffet Premium",
    description: "Trải nghiệm ẩm thực cao cấp",
    price: 499000,
    icon: "fas fa-crown",
    color: "warning",
    features: [
      "Tất cả món ăn + món đặc biệt",
      "Hải sản tươi sống",
      "Nước uống miễn phí",
      "Dessert cao cấp",
      "Phục vụ riêng biệt"
    ],
    popular: true
  },
  {
    id: 3,
    name: "Buffet Gia Đình",
    description: "Hoàn hảo cho cả gia đình",
    price: 199000,
    icon: "fas fa-home",
    color: "success",
    features: [
      "Menu thân thiện với trẻ em",
      "Nước uống miễn phí",
      "Giảm giá cho trẻ dưới 12 tuổi",
      "Không gian rộng rãi",
      "Parking miễn phí"
    ],
    popular: false
  },
  {
    id: 4,
    name: "Buffet Chay",
    description: "Thực đơn chay đa dạng và bổ dưỡng",
    price: 249000,
    icon: "fas fa-leaf",
    color: "success",
    features: [
      "100% thực đơn chay",
      "Nguyên liệu organic",
      "Nước uống miễn phí",
      "Món ăn healthy",
      "Không MSG"
    ],
    popular: false
  },
  {
    id: 5,
    name: "Buffet Hải Sản",
    description: "Tiệc hải sản tươi ngon",
    price: 699000,
    icon: "fas fa-fish",
    color: "info",
    features: [
      "Hải sản tươi sống hàng ngày",
      "Tôm hùm, cua king",
      "Sashimi và sushi",
      "Nước uống miễn phí",
      "Cocktail hải sản đặc biệt"
    ],
    popular: false
  },
  {
    id: 6,
    name: "Buffet Lẩu",
    description: "Lẩu thả ga với nhiều loại nước dùng",
    price: 349000,
    icon: "fas fa-fire",
    color: "danger",
    features: [
      "5 loại nước lẩu khác nhau",
      "Thịt bò Wagyu",
      "Nước uống miễn phí",
      "Rau củ organic",
      "Kem và tráng miệng"
    ],
    popular: false
  },
  {
    id: 7,
    name: "Buffet BBQ",
    description: "Nướng không giới hạn",
    price: 399000,
    icon: "fas fa-fire-alt",
    color: "dark",
    features: [
      "Thịt nướng cao cấp",
      "Hải sản nướng",
      "Nước uống miễn phí",
      "Salad bar phong phú",
      "Không gian ngoài trời"
    ],
    popular: false
  },
  {
    id: 8,
    name: "Buffet Tối VIP",
    description: "Trải nghiệm ẩm thực đẳng cấp",
    price: 899000,
    icon: "fas fa-gem",
    color: "purple",
    features: [
      "Menu chef đặc biệt",
      "Nước uống miễn phí",
      "Phục vụ 1:1",
      "Không gian riêng tư",
      "Live music",
      "Valet parking"
    ],
    popular: false
  }
];

const getBuffetPackages = async (req, res) => {
  try {
    res.json(buffetPackages);
  } catch (error) {
    console.error('Error fetching buffet packages:', error);
    res.status(500).json({ message: 'Lỗi khi lấy danh sách gói buffet' });
  }
};

const getBuffetPackageById = async (req, res) => {
  try {
    const { id } = req.params;
    const buffetPackage = buffetPackages.find(pkg => pkg.id === parseInt(id));

    if (!buffetPackage) {
      return res.status(404).json({ message: 'Không tìm thấy gói buffet' });
    }

    res.json(buffetPackage);
  } catch (error) {
    console.error('Error fetching buffet package:', error);
    res.status(500).json({ message: 'Lỗi khi lấy thông tin gói buffet' });
  }
};

module.exports = {
  getBuffetPackages,
  getBuffetPackageById
};

