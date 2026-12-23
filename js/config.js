// Всё, что меняется без программирования. Цены — только в USD.
window.RYOTA = {
  // en — английский, uk — украинский, ru — русский.
  types: [
    { id: "landing", name: "Landing Page", price: 150,
      note: { en: "One page, one offer", uk: "Одна сторінка, одна пропозиція", ru: "Одна страница, одно предложение" } },
    { id: "business", name: "Business Website", price: 300,
      note: { en: "Company, services, contacts", uk: "Компанія, послуги, контакти", ru: "Компания, услуги, контакты" } },
    { id: "store", name: "Online Store", price: 600,
      note: { en: "Catalog, cart, checkout", uk: "Каталог, кошик, оформлення замовлення", ru: "Каталог, корзина, оформление заказа" } },
    // includes — что уже входит в цену этого типа сайта
    { id: "premium", name: "Premium Website", price: 1000, includes: ["animations", "elements3d"],
      note: { en: "Custom design, 3D and animations included", uk: "Індивідуальний дизайн, 3D й анімації включено", ru: "Индивидуальный дизайн, 3D и анимации включены" } }
  ],
  features: [
    { id: "animations", price: 50,
      name: { en: "Animations", uk: "Анімації", ru: "Анимации" },
      note: { en: "Smooth reveals and transitions", uk: "Плавні появи та переходи", ru: "Плавные появления и переходы" } },
    { id: "elements3d", price: 150,
      name: { en: "3D elements", uk: "3D-елементи", ru: "3D-элементы" },
      note: { en: "Three-dimensional objects on the page", uk: "Об’ємні об’єкти на сторінці", ru: "Объёмные объекты на странице" } },
    { id: "mobile", price: 40,
      name: { en: "Mobile layout", uk: "Мобільна адаптація", ru: "Мобильная адаптация" },
      note: { en: "A separate layout for phones", uk: "Окреме компонування для телефона", ru: "Отдельная раскладка для телефона" } },
    { id: "pages", price: 30, max: 20,
      name: { en: "Extra pages", uk: "Додаткові сторінки", ru: "Дополнительные страницы" },
      note: { en: "Price per page", uk: "Ціна за кожну сторінку", ru: "Цена за каждую страницу" } },
    { id: "multilang", price: 80,
      name: { en: "Multiple languages", uk: "Багатомовність", ru: "Мультиязычность" },
      note: { en: "Language switcher on the website", uk: "Перемикання мов на сайті", ru: "Переключение языков на сайте" } },
    { id: "forms", price: 30,
      name: { en: "Request forms", uk: "Форми заявок", ru: "Формы заявок" },
      note: { en: "Requests reach you right away", uk: "Заявки надходять вам одразу", ru: "Заявки приходят вам сразу" } },
    { id: "seo", price: 60,
      name: { en: "SEO", uk: "SEO-оптимізація", ru: "SEO-оптимизация" },
      note: { en: "Prepares the website for search engines", uk: "Підготовка сайту до пошуку", ru: "Подготовка сайта к поиску" } }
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
