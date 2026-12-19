# FORMA

Текущая версия сайта использует frontend/src/App.jsx и Studio.jsx. Админка загружается отдельным модулем на /admin. Для релиза используйте compose.release.yaml. Старый compose.yaml и локальные инструкции остались на исходной машине, в комплект поставки не входят.

## Публичное превью

Node.js 24, npm. Из корня в PowerShell

    npm.cmd ci --prefix frontend
    npm.cmd run preview:build --prefix frontend
    frontend/node_modules/.bin/vite.cmd preview frontend --outDir preview --host 127.0.0.1 --port 4173 --strictPort

Откройте http://127.0.0.1:4173/ через HTTP. Для статического хостинга достаточно содержимого frontend/preview. Бриф сохраняется в TXT на устройстве. Сервер, отправка и административная часть отсутствуют. Для клиентской сборки с API используйте npm.cmd run build --prefix frontend. Каталог frontend/dist обслуживает Express в Docker. Черновик заказа и запись в обоих режимах живут в памяти страницы до перезагрузки.

## Новый серверный экземпляр

Нужен Docker с Compose v2. Для локальной проверки выберите свободный порт 18080, чтобы оставить действующий сайт на 8080 без изменений. Создайте приватный файл только один раз.

    if (!(Test-Path .env.release)) { Copy-Item .env.example .env.release }

В .env.release укажите следующие значения. Не используйте заглушки и не добавляйте файл в Git. Переменные из оболочки имеют приоритет.

- HTTP_PORT=18080
- APP_ORIGIN=http://127.0.0.1:18080 без завершающего слеша. Для production используйте точный https origin публичного домена.
- POSTGRES_PASSWORD задайте случайным значением из 64 hex-символов, храните в менеджере паролей. При существующем томе нужен исходный пароль роли.
- FORMA_ADMIN_KEY_SHA256 задайте hex-дайджестом отдельного случайного ключа администратора длиной 32–128 ASCII-символов. Для получения хеша в PowerShell без отображения самого ключа используйте

    $key = Read-Host "Admin key" -AsSecureString
    $bytes = [Text.Encoding]::UTF8.GetBytes([Net.NetworkCredential]::new("",$key).Password)
    ([BitConverter]::ToString([Security.Cryptography.SHA256]::Create().ComputeHash($bytes))).Replace("-","").ToLowerInvariant()
    [Array]::Clear($bytes,0,$bytes.Length)
    $key.Dispose()

Сборка и запуск локального экземпляра

    docker compose --env-file .env.release -f compose.release.yaml -p forma-local config --quiet
    docker compose --env-file .env.release -f compose.release.yaml -p forma-local up -d --build --wait
    Invoke-RestMethod http://127.0.0.1:18080/api/health

Откройте http://127.0.0.1:18080/ и /admin на том же хосте. Введите исходный ключ. Сервер хранит сессии до 6 часов в памяти одного процесса, перезапуск сбрасывает их. Cookie HttpOnly, SameSite Strict, Secure при HTTPS. Изменения требуют Origin и CSRF. Без корректного хеша административный API закрыт. Успех заявки показывается после записи в PostgreSQL, почтовая рассылка не предусмотрена.

## Будущий деплой на новый хост

Распакуйте исходники в отдельную папку. Подготовьте .env.release как выше с HTTPS origin. Настройте TLS на обратном прокси, направьте весь домен включая /api и /admin на 127.0.0.1:18080, сохраните Host и Origin. Ограничьте доступ к .env.release владельцем. На прокси настройте лимиты запросов по IP. У Express за прокси общий лимит для адреса прокси (20 заявок и 8 попыток входа за 15 минут). Проверяйте нагрузку до открытия доступа.

    docker compose --env-file .env.release -f compose.release.yaml -p forma-prod config --quiet
    docker compose --env-file .env.release -f compose.release.yaml -p forma-prod up -d --build --wait
    docker compose --env-file .env.release -f compose.release.yaml -p forma-prod ps
    curl -fsS http://127.0.0.1:18080/api/health

Проверьте также HTTPS на реальном домене, вход и приём согласованной тестовой заявки. Docker передаёт DATABASE_URL и PORT=3000 внутрь app. PostgreSQL 16 доступен только во внутренней сети. При старте InquiryRepository.init идемпотентно создаёт inquiries, поля status и service, историю inquiry_status_history и индексы. Перед обновлением сделайте дамп. Новое имя Compose создаёт пустую базу. Действующие данные автоматически не копируются.

## Резервная копия и перенос

Используйте профиль источника. Для исходного локального project-db-1 замените префикс docker compose ... exec -T db на docker exec project-db-1, а docker compose ... cp db:/tmp/forma.dump на docker cp project-db-1:/tmp/forma.dump. Храните дамп вне репозитория с ограниченным доступом. Выбирайте уникальное имя файла.

    docker compose --env-file .env.release -f compose.release.yaml -p forma-prod exec -T db pg_dump -U forma -d forma -Fc -f /tmp/forma.dump
    docker compose --env-file .env.release -f compose.release.yaml -p forma-prod cp db:/tmp/forma.dump ../forma-backup.dump

Для переноса в новый пустой профиль сначала запустите только db. Не восстанавливайте поверх заполненной базы. На время финального переноса остановите запись на источнике по согласованию.

    docker compose --env-file .env.release -f compose.release.yaml -p forma-restore up -d db --wait
    docker compose --env-file .env.release -f compose.release.yaml -p forma-restore cp ../forma-backup.dump db:/tmp/forma.dump
    docker compose --env-file .env.release -f compose.release.yaml -p forma-restore exec -T db pg_restore -U forma --exit-on-error --single-transaction -d forma /tmp/forma.dump
    docker compose --env-file .env.release -f compose.release.yaml -p forma-restore exec -T db psql -U forma -d forma -c "SELECT count(*) FROM inquiries"

Сверьте количество заявок и записей истории. Для запуска восстановленного экземпляра используйте up -d --build --wait с именем forma-restore и отдельным свободным портом с соответствующим APP_ORIGIN. Для отката верните прокси на прежний экземпляр. Сохраняйте его том и не используйте down -v для рабочих профилей.

## Воспроизведение проверок

Установите Chrome и запустите Docker Desktop. После сборки превью выполните

    npm.cmd ci --prefix backend
    npm.cmd ci --prefix qa
    powershell.exe -NoProfile -File qa/test.ps1

Скрипт создаёт изолированный Compose-проект на 18943 со случайными реквизитами и удаляет его тестовый том. Не направляйте тесты на действующий сервер. Снимки сохраняются в qa/screens.

Проверено на тестовых данных

- В Chrome на 1440, 821, 390 и 320 px нет горизонтальной прокрутки. При 390 × 844 кнопка повтора полностью видна. Включён reduced motion. Проверены ссылки по якорям, меню, касание и Enter.
- Повторить заказ → Коробка S → 0 блокирует сохранение → 130 → Сохранить → 704 000 сум вместо 680 000.
- Тираж 150 → докупить 78 заготовок и 2100 см ленты. Перенос с 12:00 на 16:30 → подтверждение → отмена → подтверждение.
- Статический бриф скачан с заданным текстом. Серверная заявка открыта в админке после входа. Без сессии получен 401, неверный ввод дал 400.
- Четыре теста Node проверили доступ, Origin, CSRF, истечение и отзыв сессий, лимиты, валидацию, повторную миграцию, поиск, смену статуса и аудит. Дамп тестовой базы восстановлен в отдельную базу с одной заявкой.
- Публичный домен, TLS, реальные ключи и перенос действующих данных не проверялись.