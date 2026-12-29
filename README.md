# SNTF MOBILE

Private development folder for the SNTF MOBILE open-world game prototype.

## Current build

- Browser prototype
- Realistic rigged character (`models/hero.glb`) with Idle, Walk, Run and punch animations
- Empty test arena
- Mobile touch controls and keyboard controls
- Drag on the screen to turn the camera, pinch or wheel to zoom, camera button (V) cycles shoulder, far and first person
- Joystick partly down: hero walks backwards facing forward; pushed to the edge he turns and runs
- Hero blinks, looks where the camera looks, leans into turns
- HUD: joystick (push to the edge to run), jump, minimap, health, armor, money
- Attacks: left, right three times in a row, the seventh hit is a special kick (double kick in one combo, spinning crescent in the next); a pause over 0.7 s restarts the combo; then the hero holds a guard stance for 2 seconds. See `CREDITS.md`
- Jump: standing jump with a squat and landing, or a running leap when jumping from a run
- Rage ring around the hit button: every landed hit fills it (12 hits); when full, the next hit near a target is the super strike (four heavy blows, the target flies back, slow motion)
- Stamina: running, jumping and hitting spend it; below 30% the run slows down; empty means a weary walk, swaying on the spot, heavy breathing and slower punches until it recovers; thin line above health (white, yellow at 60%, orange at 30%), hidden when full
- Crouch button (C): toggles; the hero can walk crouched; running, jumping or hitting stands him up
- Punches also work while walking (upper body only); the kick stops the hero
- Invisible hit square around a target: 3x3 m standing (the hero turns and steps so the fist or foot itself reaches the target), 2x2 m while walking; outside it punches miss
- Training dummy (`models/boxer.glb`; earlier versions are `models/boxer-training.glb` and the grey `models/dummy.glb`): sways from punches, falls from the special kick, gets up after about 3 seconds
- Placeholders for now: chat, settings, money and health values
- HUD icons: Lucide (ISC)

## Files

- `index.html`: page and on-screen buttons
- `game.js`: game code (character, camera, controls, arena)
- `lib/three.js`: three.js 0.188.0 with GLTFLoader (MIT)
- `models/hero.glb`: Male_Adult_20 from Microsoft Rocketbox (MIT, see `models/LICENSE-Microsoft-Rocketbox.md`)

Open through a web server, not as a local file.

The project is being expanded step by step.

## Бой с боксёром

Спокоен, пока его не тронули. Бьёт левой и правой, иногда блокирует (блок пробивают нога и спецудар), после серии устаёт. От удара можно пригнуться или отойти. Победа — 50 лей. Проигрыш — герой встаёт с полным здоровьем, деньги остаются.

## Площадь

`square.js` строит площадь Василе Александри в Бельцах по контурам из `square-data.js` (OpenStreetMap, метры; x — восток, z — юг). Возвращает `resolve` (стены), `view` (камера у стен) и `draw` (мини-карта). Театр, Moldtelecom и дом Бодеску сделаны по фото 2011–2021 годов; каркас UNIC, «Патрия», высотка North, магазины перед ней, «Mir», фонтан после ремонта, паспортный стол, танк и крыша театра — по фото 2017–2026 годов. Места домов сверены с картой. К северу — площадь у примэрии: примэрия, Штефан чел Маре, колокольня собора, Bomba и Bonus (фото 2018–2025 годов). Рядом с танком — Центральный парк с аллеей и мемориалом Высоцкого, ресторан Oliva, лицей Гоголя (школа №6) и рынок (фото 2017–2025 годов). Где можно ходить, задают `ZONES` и `EDGE` в `game.js`. Высота остальных домов примерная.

## Цвета и текстуры

Цвета не придуманы: они измерены по фотографиям Бельц. Плитка площади `#a4a2a3`, кирпич театра `#c1815e`, дом Ștefan cel Mare 37 `#ccb59b`, примэрия на солнце `#cfc098`, асфальт `#6c6c69`. Розовый дом Бодеску на самом деле розовый. Обычные дома в `square.js` (`tones`, `roofs`) берут цвета только из этого набора: известняк, серый бетон, светлая штукатурка, серый шифер, изредка тёмно-красная крыша. Снимки поверхностей лежат в `textures/`; `skin()` кладёт мелкую фактуру на стену и обходит окна.

## Прохожие

`people.js`: 20 человек вокруг героя (`COUNT`), дальше 64 м (`FAR`) они убираются и появляются в другом месте, вне поля зрения. Ходят по сети `walk-data.js`: только плитка, тротуары и дорожки, прямые между точками проверены на стены, деревья и лавки. Если меняется карта или что-то ставится на дорожку, сеть надо собрать заново. Обходят героя, боксёра и друг друга, от драки уходят быстрым шагом. Ударить их нельзя.

## Машина

`car.js`: ВАЗ 2107, физика DrivePhysicsLab + Rapier (`lib/drive.js`: подвеска, шины, задний привод, коробка). Настройки езды в `TUNE` в начале файла. Кнопка с машиной появляется в 3,4 м от неё; выйти можно медленнее 3 м/с.

Экран водителя (`.cardrive` в `index.html`): стрелки, газ, тормоз (он же задний ход), ручник, сигнал, фары, выход. Палец можно переводить между стрелками и между педалями. Клавиатура: WASD, пробел — ручник, H — сигнал, L — фары, E — сесть и выйти. Панель: обороты, скорость, бензин, целость машины, лампы фар, ручника, мотора и поворотников (они включаются сами, когда держишь стрелку на небольшой скорости).

- Бензин: бак 39 л, в начале 30 л. Последние 2 л не тратятся (`reserve`), пока в игре нет заправки.
- Целость: уменьшается от ударов сильнее 2,6 м/с. Ниже 35 % загорается лампа и идёт дым, ниже 30 % машина едет хуже. Ремонта пока нет, целой она становится после перезапуска.
- Свет фар и фонарей — светящиеся накладки, без настоящих источников: на телефоне они дорогие.
- Герой за рулём: поза `SIT` в `game.js`, поворот костей из спокойной стойки. Дверь и посадка ещё не анимированы.
- Прохожие отходят с дороги, машина их не сбивает. Значок марки оставлен по решению автора игры; перед выходом в магазин приложений его надо заменить своим.
