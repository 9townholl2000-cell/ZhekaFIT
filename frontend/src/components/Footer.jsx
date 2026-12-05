export function Footer() {
  return (
    <footer className="footer">
      <div className="container footer__grid">
        <div>
          <p className="footer__logo">ZhekaFit</p>
          <p>Фитнес-клуб у набережной. Тренируйтесь рядом с домом.</p>
        </div>
        <div>
          <h3>Адрес</h3>
          <p>Москва, Набережная улица, 12</p>
          <p>5 минут пешком от метро «Речной вокзал»</p>
        </div>
        <div>
          <h3>Часы работы</h3>
          <p>Ежедневно 06:00–24:00</p>
          <p>Бассейн 07:00–23:00</p>
        </div>
        <div>
          <h3>Контакты</h3>
          <p>
            <a href="tel:+74951234567">+7 495 123-45-67</a>
          </p>
          <p>
            <a href="mailto:hello@zhekafit.ru">hello@zhekafit.ru</a>
          </p>
        </div>
      </div>
      <div className="container footer__bottom">
        <p>© {new Date().getFullYear()} ZhekaFit. Учебный проект.</p>
      </div>
    </footer>
  );
}
