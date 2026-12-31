# Play 1.2.2 (17) · исходный кандидат

База [1.2.1 (16)](https://github.com/doctorcto99-sketch/production-calendar-kz/commit/1cdf78c4754efde52a741adcf7a1201921685e74). Новая версия и код выбраны для монотонного перехода. Один applicationId com.timontools.productioncalendar.kz и прежний origin WebView. Исходные файлы GitHub и прежний SHA256SUMS остаются без изменений. Для Play используется play/INPUTS.sha256: он покрывает все assets/, res/, src/, AndroidManifest.xml и сценарии преобразования/сборки/аудита, включая privacy.txt. Документы README/TESTING и регистрация тестировщиков не являются входами компиляции; историческая корневая контрольная сумма README относится к базе 1.2.1 и не применяется к новому README. Независимо от этого проверены все 107 исходных файлов исходного архива и текущие 73 Git blobs. Корневой build.sh создаёт только прежний GitHub APK с обновлениями, API 35. Для Play используйте только play/build.sh. Код и тесты дополнения распространяются по GPL-3.0-only, см. LICENSE. Команды из корня.

~~~sh
sha256sum -c play/INPUTS.sha256
mkdir -p out
# Каталог out/play-input должен быть новым
python3 play/prepare.py out/play-input
python3 play/audit.py out/play-input
bash play/regress.sh out/play-input
# Опционально с Python Playwright, готовым Chromium и переменной CHROME
bash play/browser.sh out/play-input out/screens
# JDK 21, zip/unzip, Android SDK Platform 36, Build Tools 36.0.0
export ANDROID_HOME=/path/to/android-sdk
export BUNDLETOOL=/path/to/bundletool-all-1.18.2.jar
bash play/build.sh
~~~

Результат при успешной сборке — out/play-17/production-calendar-1.2.2-play-unsigned.aab и manifest.xml. Сценарий создаёт входы в новом временном каталоге, применяет aapt2 --proto-format, D8 и bundletool build-bundle, validate, dump manifest. Затем проверяет DEX, отсутствие подписи, ресурсы и разрешения. Сам ничего не загружает. Не используйте ZIP с исходниками вместо AAB.

Проверки исходников требуют Python 3.11+, Node 22+ и JDK 21. Вариант сохраняет локальную базу. Для системного возврата с API 33 включён OnBackInvokedDispatcher с прежней логикой закрытия инструкции и диалогов. На Android 26–32 остаётся onBackPressed. На устройстве проверить системный возврат, клавиатуру, отступы, уведомления, экспорт, перенос 16 → 17 на одной подписи. Сначала сохранить JSON.

## Перед загрузкой

- Согласовать сертификат подписи приложения с действующим GitHub APK. Ключ загрузки и ключ подписи приложения имеют разные роли. Если Play подпишет другим сертификатом, обновление установленной копии поверх прежнего пакета не пройдёт. Коды следующих релизов согласовывать между каналами.
- Привести публичную политику к утверждённой редакции с реальным именем издателя из Console и датой действия. Разместить RU/EN по общедоступному постоянному HTTPS URL без авторизации, вне PDF. Указать URL в Console. Полный русский текст доступен внутри приложения. Публичный канал поддержки — GitHub Issues. Подтверждённого адреса поддержки для обязательного поля email нет. Не публиковать личную переписку.
- Повторно сверить Data safety с реальными условиями НБК. Не заявлять автоматически об отсутствии любых передач. GitHub Issues не предназначен для конфиденциальных данных. Источники норм и ограничения приведены в STORE.md.
- [Target API](https://support.google.com/googleplay/android-developer/answer/11926878?hl=ru), [обновления](https://support.google.com/googleplay/android-developer/answer/16559646), [установка пакетов](https://support.google.com/googleplay/android-developer/answer/12085295), [Data safety](https://support.google.com/googleplay/android-developer/answer/10787469), [сборка](https://developer.android.com/build/building-cmdline#bundletool), [bundletool](https://github.com/google/bundletool/releases/tag/1.18.2).
