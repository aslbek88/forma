import React, { useState, useEffect, useRef } from "react";
import "@fontsource-variable/onest";
import "./studio.css";

const money = (n) => n.toLocaleString("ru-RU") + " сум";
const goods = [
  ["Коробка S", "180 × 120 мм", 2400],
  ["Коробка M", "320 × 240 мм", 3600],
  ["Тубус", "Ø 80 × 450 мм", 5200],
];
const original = [120, 80, 20];
function Pack({ i }) {
  return (
    <svg className="pack" viewBox="0 0 80 80" aria-hidden="true">
      {i === 2 ? (
        <g transform="rotate(38 40 40)">
          <path fill="#b67037" d="M26 13h28v54q-14 10-28 0Z" />
          <path fill="#edb678" d="M26 13h19v58q-12 1-19-4Z" />
          <path fill="#252836" d="M26 56q14 8 28 0v9q-14 8-28 0Z" />
          <ellipse cx="40" cy="13" rx="14" ry="6" fill="#ffe0ad" />
        </g>
      ) : (
        <g transform={i ? "translate(0 -2)" : "translate(6 14) scale(.86 .74)"}>
          <path fill="#ffd59c" d="M5 23 36 7 75 23 44 41Z" />
          <path fill="#e5a465" d="M5 23 44 41V76L5 57Z" />
          <path fill="#ab602f" d="M44 41 75 23V57L44 76Z" />
          <path fill="#30323a" d="M20 15 59 32V46L66 42V28L27 12Z" />
          <path fill="white" d="M10 38 27 46V59L10 51Z" />
          <path stroke="#30323a" strokeWidth="2" d="m13 43 10 5m-10-1 6 3" />
        </g>
      )}
    </svg>
  );
}
function Arrow() {
  return (
    <span className="arrow" aria-hidden="true">
      ↗
    </span>
  );
}
function Portal() {
  const [qty, set] = useState(original),
    [mode, change] = useState("order");
  const edit = mode === "edit",
    start = mode === "order";
  const invalid = qty.some((n) => !Number.isInteger(n) || n < 1 || n > 999);
  const first = useRef(null);
  useEffect(() => {
    if (edit) first.current.focus({ preventScroll: true });
  }, [edit]);
  return (
    <article id="portal" className="blue">
      <div className="bar">
        <span>B2B-портал</span>
        <small>Тестовые данные</small>
      </div>
      <div className="sheet">
        <div className="bar">
          <h3 aria-live="polite">
            {start ? "Заказ № 482" : edit ? "Черновик" : "Черновик сохранён"}
          </h3>
          <small className="pill">{start ? "Доставлен" : "Локально"}</small>
        </div>
        {goods.map(([name, size, price], i) => (
          <div className="item" key={name}>
            <Pack i={i} />
            <div>
              <b>{name}</b>
              <small>{size}</small>
            </div>
            {edit ? (
              <input
                ref={i === 0 ? first : null}
                aria-label={name}
                type="number"
                inputMode="numeric"
                min="1"
                max="999"
                value={qty[i]}
                onChange={(e) =>
                  set(
                    qty.map((n, j) =>
                      i === j
                        ? e.target.value === ""
                          ? ""
                          : Number(e.target.value)
                        : n,
                    ),
                  )
                }
              />
            ) : (
              <span>{qty[i]} шт.</span>
            )}
          </div>
        ))}
        <div className="bar total" aria-live="polite">
          {invalid ? (
            "Введите от 1 до 999 штук"
          ) : (
            <>
              Итого{" "}
              <b>{money(qty.reduce((s, n, i) => s + n * goods[i][2], 0))}</b>
            </>
          )}
        </div>
        <div className="actions">
          {!start && (
            <button
              onClick={() => {
                set(original);
                change("order");
              }}
            >
              Сбросить
            </button>
          )}
          <button
            className="primary"
            disabled={invalid}
            onClick={() => change(edit ? "saved" : "edit")}
          >
            {start ? "Повторить заказ" : edit ? "Сохранить" : "Изменить"}{" "}
            <Arrow />
          </button>
        </div>
      </div>
    </article>
  );
}
function Factory() {
  const [count, set] = useState(100);
  const ok = Number.isInteger(count) && count >= 1 && count <= 9999;
  return (
    <div className="factory">
      <div className="bar">
        Производственная ERP <small>Демо</small>
      </div>
      <label>
        Тираж коробок M, шт.
        <input
          type="number"
          inputMode="numeric"
          min="1"
          max="9999"
          value={count}
          onChange={(e) => set(e.target.value === "" ? "" : +e.target.value)}
        />
      </label>
      <div aria-live="polite">
        {ok
          ? [
              [1, 72, "Заготовки", "шт."],
              [35, 3150, "Лента", "см"],
              [2, 240, "Скобы", "шт."],
            ].map(([unit, stock, name, measure]) => {
              const need = unit * count;
              return (
                <div className="stock" key={name}>
                  <div className="bar">
                    {name}
                    <b>
                      {need > stock
                        ? "Докупить " + (need - stock) + " " + measure
                        : "Хватает"}
                    </b>
                  </div>
                  <meter
                    min="0"
                    max={need}
                    value={Math.min(stock, need)}
                    aria-label={name}
                  />
                  <small>
                    На складе {stock} из {need} {measure}
                  </small>
                </div>
              );
            })
          : "Введите целое число от 1 до 9 999"}
      </div>
    </div>
  );
}
function Booking() {
  const [slot, set] = useState("12:00"),
    [mode, change] = useState(""),
    [next, pick] = useState("");
  return (
    <div className="phone">
      <div className="bar">
        Мои записи <small>Демо</small>
      </div>
      <h3>Занятие по пилатесу</h3>
      <p aria-live="polite">{slot ? "Суббота, " + slot : "Запись отменена"}</p>
      {mode === "move" ? (
        <>
          <div className="actions">
            {["10:00", "12:00", "16:30"].map((t) => (
              <button
                key={t}
                disabled={slot === t}
                aria-pressed={next === t}
                onClick={() => pick(t)}
              >
                {t}
              </button>
            ))}
          </div>
          <button
            className="primary"
            disabled={!next}
            onClick={() => {
              set(next);
              change("");
            }}
          >
            Подтвердить перенос
          </button>
        </>
      ) : mode === "cancel" ? (
        <button
          className="primary"
          onClick={() => {
            set("");
            change("");
          }}
        >
          Подтвердить отмену
        </button>
      ) : slot ? (
        <button
          className="primary"
          onClick={() => {
            pick("");
            change("move");
          }}
        >
          Перенести <Arrow />
        </button>
      ) : (
        <button onClick={() => set("12:00")}>Начать заново</button>
      )}
      {slot && (
        <button onClick={() => change(mode ? "" : "cancel")}>
          {mode ? "Назад" : "Отменить запись"}
        </button>
      )}
    </div>
  );
}
function Brief({ server }) {
  const [status, set] = useState("");
  async function submit(e) {
    e.preventDefault();
    const form = e.currentTarget,
      data = Object.fromEntries(new FormData(form));
    if (
      !data.message.trim() ||
      !data.name.trim() ||
      !/^\S+@[^@\s]+\.[^@\s]+$/.test(data.email)
    )
      return set("Проверьте имя, почту и описание задачи.");
    if (import.meta.env.MODE !== "production") {
      const link = document.createElement("a");
      link.href = URL.createObjectURL(
        new Blob([data.name + "\n" + data.email + "\n\n" + data.message], {
          type: "text/plain;charset=utf-8",
        }),
      );
      link.download = "forma-brief.txt";
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 5000);
      return;
    }
    set("Отправляем…");
    try {
      const response = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (response.status !== 201 || !(await response.json()).ok) throw Error();
      form.reset();
      set("Заявка сохранена. Спасибо!");
    } catch {
      set("Не удалось подтвердить отправку. Текст остался в форме.");
    }
  }
  return (
    <form onSubmit={submit}>
      <label>
        Имя
        <input required name="name" maxLength="100" autoComplete="name" />
      </label>
      <label>
        Электронная почта
        <input
          required
          type="email"
          name="email"
          autoComplete="email"
          maxLength="254"
        />
      </label>
      <label>
        Что хотите изменить?
        <textarea
          required
          name="message"
          maxLength="3000"
          rows="4"
          placeholder="Например, дилеры присылают заказы в чат. Хотим собирать их в одном месте."
        />
      </label>
      {!server && (
        <p>
          Статическое превью. Бриф скачивается на устройство, данные никуда не
          отправляются.
        </p>
      )}
      <button className="primary" disabled={status === "Отправляем…"}>
        {server ? "Отправить заявку" : "Скачать бриф"} <Arrow />
      </button>
      <div role="status">{status}</div>
    </form>
  );
}

const services = [
  [
    "Сайты и B2B-порталы",
    "Соберём каталог, персональные цены и историю заказов в кабинете дилера. Свяжем его с учётной системой.",
    "portal",
  ],
  [
    "ERP и автоматизация",
    "Соединим склад, закупки и план выпуска. Покажем, каких материалов не хватает до запуска партии.",
    "erp",
  ],
  [
    "Мобильные приложения",
    "Спроектируем запись, оплату и уведомления, чтобы клиенты могли управлять визитами без звонков.",
    "mobile",
  ],
  [
    "UX/UI-дизайн",
    "Найдём, где пользователи теряются, проверим новый сценарий на прототипе и соберём библиотеку компонентов.",
    "contact",
  ],
];
const processSteps = [
  [
    "Разбор задачи",
    "Вместе проходим текущий процесс и договариваемся, как проверить результат.",
  ],
  [
    "Прототип",
    "Собираем ключевые экраны. Даём будущим пользователям пройти сценарий и исправляем неудобные места.",
  ],
  [
    "Разработка",
    "Подключаем данные и интеграции. На каждом этапе показываем работающую версию.",
  ],
  [
    "Запуск",
    "Проверяем доступы и работу на устройствах, обучаем команду и передаём документацию.",
  ],
];
function Logo() {
  return (
    <a className="logo" href="#home">
      <img src={import.meta.env.BASE_URL + "forma-icon.svg"} alt="" />
      FORMA
    </a>
  );
}
export default function Studio({ server }) {
  const [open, toggle] = useState(false);
  const menu = useRef(null);
  useEffect(() => {
    const jump = () =>
      document
        .getElementById(location.hash.slice(1))
        ?.scrollIntoView({ behavior: "instant" });
    jump();
  }, []);
  return (
    <div id="home">
      <header
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) toggle(false);
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            toggle(false);
            menu.current.focus();
          }
        }}
        onClick={(e) => {
          if (e.target.closest("a")) toggle(false);
        }}
      >
        <div className="wrap bar">
          <Logo />
          <button
            ref={menu}
            className="menu"
            aria-expanded={open}
            onClick={() => toggle(!open)}
          >
            {open ? "Закрыть" : "Меню"}
          </button>
          <nav className={open ? "open" : ""}>
            <a href="#services">Услуги</a>
            <a href="#projects">Проекты</a>
            <a href="#process">Процесс</a>
          </nav>
          <a className="cta" href="#contact">
            Обсудить проект <Arrow />
          </a>
        </div>
      </header>
      <main className="wrap">
        <section className="hero grid">
          <div>
            <h1>
              Сайты, ERP
              <br />и приложения
              <br />
              <em>для бизнеса</em>
            </h1>
            <p>
              Проектируем интерфейсы и пишем код. Связываем заказы, склад и
              производство в одной системе.
            </p>
            <a className="cta primary" href="#projects">
              Попробовать проекты <Arrow />
            </a>
          </div>
          <Portal />
        </section>
        <section id="services" className="grid block">
          <h2>Услуги</h2>
          <div>
            {services.map(([title, body, id]) => (
              <a className="row" href={"#" + id} key={id}>
                <h3>
                  {title} <Arrow />
                </h3>
                <p>{body}</p>
              </a>
            ))}
          </div>
        </section>
        <section className="block" id="projects">
          <h2>Проекты в действии</h2>
          <p>Три интерактивных примера на тестовых данных.</p>
          <a className="row back" href="#portal">
            B2B-портал · Повторить заказ и изменить количество <Arrow />
          </a>
          <div className="grid example" id="erp">
            <div>
              <h3>
                Проверить запасы
                <br />
                до запуска партии
              </h3>
              <p>
                Измените тираж. Для одной коробки нужна одна заготовка, 35 см
                ленты и две скобы. ERP рассчитает закупку с учётом остатков.
              </p>
            </div>
            <Factory />
          </div>
          <div className="grid example" id="mobile">
            <div>
              <h3>
                Перенести занятие
                <br />
                без звонка в студию
              </h3>
              <p>
                Выберите другое время или отмените запись. Приложение запросит
                подтверждение перед изменением.
              </p>
            </div>
            <div className="apricot">
              <Booking />
            </div>
          </div>
        </section>
        <section className="grid block" id="process">
          <h2>Как работаем</h2>
          <div>
            {processSteps.map(([title, p]) => (
              <div className="row" key={title}>
                <h3>{title}</h3>
                <p>{p}</p>
              </div>
            ))}
          </div>
        </section>
        <section className="grid block" id="contact">
          <div>
            <h2>
              Обсудим
              <br />
              ваш проект?
            </h2>
            <p>
              Расскажите, кто будет пользоваться продуктом и какую задачу нужно
              решить.
            </p>
          </div>
          <Brief server={server} />
        </section>
      </main>
      <footer className="wrap bar">
        <Logo />
        <a href="#home">Наверх ↑</a>
      </footer>
    </div>
  );
}
