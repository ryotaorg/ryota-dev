// Всё, что меняется без программирования. Цены — только в USD.
window.RYOTA = {
  types: [
    { id: "landing",  name: "Landing Page",     price: 150,  note: "Одна страница, одно предложение" },
    { id: "business", name: "Business Website", price: 300,  note: "Компания, услуги, контакты" },
    { id: "store",    name: "Online Store",     price: 600,  note: "Каталог, корзина, оформление заказа" },
    { id: "premium",  name: "Premium Website",  price: 1000, note: "Индивидуальный дизайн каждого экрана" }
  ],
  features: [
    { id: "animations", name: "Анимации",               price: 50,  note: "Плавные появления и переходы" },
    { id: "elements3d", name: "3D-элементы",            price: 150, note: "Объёмные объекты на странице" },
    { id: "mobile",     name: "Мобильная адаптация",    price: 40,  note: "Отдельная раскладка для телефона" },
    { id: "pages",      name: "Дополнительные страницы", price: 30, note: "Цена за каждую страницу", max: 20 },
    { id: "multilang",  name: "Мультиязычность",        price: 80,  note: "Переключение языков на сайте" },
    { id: "forms",      name: "Формы заявок",           price: 30,  note: "Заявки приходят вам сразу" },
    { id: "seo",        name: "SEO-оптимизация",        price: 60,  note: "Подготовка сайта к поиску" }
  ],

  // Ваш ник в Telegram без @. Клиенту откроется чат с вами с готовым текстом заявки.
  telegram: "iryots",

  // Необязательно: автоматическая отправка. Если адрес указан, используется он, а не чат.
  // Адрес, который принимает заявку POST-запросом в JSON (Formspree, свой сервер и т. п.).
  // Если пусто и это поле, и telegram, посетитель получает готовый текст заявки для копирования.
  orderEndpoint: "",

  // Например: { label: "Telegram", url: "https://t.me/ваш_ник" }
  contacts: [],

  ratesUrl: "https://open.er-api.com/v6/latest/USD",
  // Настоящий курс от 22.12.2026. Нужен, только если API недоступен при самом первом визите.
  fallbackRates: { updated: 1797897751000, rates: { USD: 1, UAH: 45.237205, RUB: 83.054605, EUR: 0.934632 } }
};
