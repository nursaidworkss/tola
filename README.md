# TOLA

Концепт рекламной страницы для одежды: 3D-куртка сплетается из нитей света. Бренд вымышленный, это сказано в конце страницы.

- Запуск: `python -m http.server 5575` в этой папке, затем http://localhost:5575. Двойным кликом по `index.html` 3D-модель не загрузится.
- Цвета и Telegram: `js/config.js`
- Тексты: `index.html`, русский внутри тегов, английский в `data-en`
- 3D-сцена: `js/scene.js`, кнопки и разделы: `js/app.js`
- Модель куртки: `node tools/jacket.mjs` заново собирает `assets/jacket.bin`
- Ссылки: `?lang=en`, `?color=coal|ice|ember|firuza`

Размеры S–XXL в подборе примерные. Для настоящего бренда нужна его таблица (`sizeI` в `js/app.js`).
Сайт: https://tolaqa.vercel.app. Если адрес сменится, поправь его в `og:url`, `og:image` и `canonical` в `index.html`.
Библиотек и платных сервисов нет. Шрифт Geologica загружается с Google Fonts.
