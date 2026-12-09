# Сквозная проверка сценариев аренды

Прогоняет все сценарии партнёра и администратора (ПК 1440px и телефон 390px) на настоящем
фронтенде, но с поддельным Supabase в памяти — рабочая база не затрагивается.

```bash
npm run dev            # в одном терминале (http://localhost:5173)
npm i -D playwright && npx playwright install chromium   # один раз
OUT=/tmp/shots node e2e/run.cjs          # все 4 прогона, скриншоты в $OUT
ONLY=pd|pm|ad|am node e2e/run.cjs        # только партнёр ПК / партнёр моб / админ ПК / админ моб
```

Тестовые входы (только в поддельной базе): `partner.pvl@test.kz`, `partner.atr@test.kz`,
`aidar.karabalayev@firstdelivery.kz`, пароль `test1234`.
