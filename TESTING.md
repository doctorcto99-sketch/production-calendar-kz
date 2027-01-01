# Закрытое тестирование / Closed testing

**Статус:** версия 1.3.5 (23) отправлена в Google Play на проверку закрытого теста Alpha. Исходный код версии 1.3.5 (23) [опубликован на GitHub](https://github.com/doctorcto99-sketch/production-calendar-kz/tree/play-1.3.5-closed-test-source/play23). Подписанный пакет приложения (AAB) версии 1.3.5 (23) передан на проверку; по состоянию на 1 января 2027 года, 21:46 (Алматы), выпуск ещё на рассмотрении Google Play. Требуемый этап с минимум 12 тестировщиками, непрерывно подключёнными 14 дней, ещё не начат. Ищем 16–20 добровольцев, чтобы иметь запас на случай выбывания; это цель набора, а не число уже подключившихся. Официальная ссылка Google Play для подключения не опубликована; установка из закрытого теста пока недоступна. [Сообщить об интересе к тестированию](https://github.com/doctorcto99-sketch/production-calendar-kz/issues/new?template=closed-test.yml) можно через публичную форму. Не указывайте там адрес Google-аккаунта, телефон или другие личные сведения.

Готовящаяся версия: 1.3.5 (23), Android 8.0+ (minSDK 26), target SDK 36. До подтверждения фактического тестового выпуска не удаляйте предыдущую установку. Сначала сохраните локальную резервную копию. Не передавайте личные данные.

### Как получить доступ к закрытому тесту
Сейчас используется список допуска по адресам Google-аккаунтов. Если вы хотите участвовать, сообщите об интересе в форме выше или напишите на публичный адрес поддержки **timinc.support@gmail.com** с темой «Calendar Alpha». Для включения в список можно добровольно сообщить только адрес Google-аккаунта, который используется в Google Play на вашем телефоне, **личным письмом**, а не публичным комментарием или заявкой GitHub. Адрес нужен только для допуска к этому тесту. После публикации версия и официальная ссылка появятся здесь; используйте тот же аккаунт Google. Если вы уже участвуете во внутреннем тестировании этого приложения, сначала выйдите из внутреннего теста и затем присоединитесь к закрытому. Никакие оплаты или установки других приложений не требуются.

## Проверка за 5 минут
Пример полностью вымышленный. Не используйте реальные сведения работодателя, зарплату, алименты, заметки или файлы.
1. Установите приложение из официального закрытого теста после его запуска. Выберите январь 2027 года.
2. Настройте вахту 22/22: дата начала 1 января 2027, начало с работы, 12 часов, перерыв 0 минут.
3. В зарплате выберите почасовую ставку 2 000 ₸, без дополнительных начислений, повышенной оплаты праздничных/выходных и переработки; расчёт по графику.
4. Ожидаемый план января — **264 часа**.
5. В один рабочий день (1 января) введите факт 8 часов вместо 12. Ожидаемая оценка по графику — **260 часов и 520 000 ₸ начислено до удержаний**. Отдельный счётчик введённого факта показывает 8 часов, потому что отмечена только одна дата. Эти результаты проверены по исходному коду; задача теста — подтвердить понятность и работу реального приложения.
6. Сообщите, что получилось, где было неудобно и совпали ли ожидаемые и фактические результаты. Не публикуйте финансовые или личные данные.

## Дополнительные задачи
- Попробуйте 90/30 или другой свой график, перелистывание месяцев и масштабирование дня/недели/года.
- Выберите светлую/тёмную тему и перезапустите приложение.
- Создайте вымышленную заметку и напоминание; проверьте результат с учётом разрешений Android.
- Экспортируйте и импортируйте **только тестовые** данные; перед импортом проверьте предупреждение о замене истории.
- Если есть старая APK-версия, не удаляйте её и не пытайтесь принудительно заменить: сначала проверьте совместимость подписи и сделайте резервную копию.

## Как сообщить об ошибке
[Форма](https://github.com/doctorcto99-sketch/production-calendar-kz/issues/new?template=closed-test.yml): версия приложения, модель устройства/версия Android (по желанию), короткие шаги, ожидание, фактический результат, что улучшить. Скриншоты только с вымышленными данными и без личных сведений. Участие добровольное.

Когда закрытый тест будет активен, подключитесь по официальной ссылке на том же аккаунте Google, что используется в Google Play на телефоне, и оставайтесь в тестировании непрерывно 14 дней. Установите приложение бесплатно и регулярно проверяйте его функции в течение теста; присылайте честную обратную связь, в том числе об ошибках или неудобствах. Покупки, оценки и обмен установками не требуются. Заявка в GitHub сама по себе не включает вас в закрытый тест и не запускает отсчёт. [Правила Google](https://support.google.com/googleplay/android-developer/answer/14151465?hl=ru).

## English
Version 1.3.5 (23) has been submitted for Google Play closed Alpha review. The [1.3.5 (23) source code](https://github.com/doctorcto99-sketch/production-calendar-kz/tree/play-1.3.5-closed-test-source/play23) is published, and a signed Android App Bundle (AAB) has been prepared. As of January 1, 2027, 21:46 (Almaty time), the release is still under Google Play review. The required stage with at least 12 testers continuously opted in for 14 days has not started. Our recruitment target is 16–20 volunteers to allow for dropouts; this is a target, not a confirmed tester count. The official Google Play opt-in link has not been published; installation from the closed test is not available yet. Volunteers can register interest through the public form above; do not publish Google account emails, phone numbers or personal data.
**Getting access:** The Alpha track uses an email allowlist. Register interest above or contact the public support mailbox **timinc.support@gmail.com** with subject “Calendar Alpha”. To be added, volunteers may provide only the Google account email used on their Android device in a private email, never a public issue/comment. It is needed only for test eligibility. After the release is available, the official opt-in link will appear here; use the same Google account. If already opted into internal testing for this app, leave internal testing before opting into closed testing. Do not send personal documents, phone numbers, or real payroll data.

Quick synthetic scenario: Jan 2027, rotational schedule 22 on/22 off starting Jan 1 on duty, 12 h, no unpaid break, hourly 2,000 KZT, extras disabled. The planned total is 264 h. Record 8 actual hours on Jan 1: schedule-based estimated total 260 h, gross 520,000 KZT before deductions; the separately entered actual-hours counter is 8 h. Report usability, expected/actual behavior and your Android version using fictional data only. Remain opted in for the required 14 continuous days and genuinely test the app when the official closed test is open. No purchases, ratings or test swaps are required.
