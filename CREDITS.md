# Credits

- Hero model and Idle, Run motions: Microsoft Rocketbox, MIT, see `models/LICENSE-Microsoft-Rocketbox.md`. Model modified.
- Guard, PunchL, PunchR, Kick, Kick2, Kick3, Back, BackStop, RunJump motions: Open Motion Project by ACCAD / The Ohio State University, CC BY 3.0 (https://creativecommons.org/licenses/by/3.0/), https://accad.osu.edu/research/motion-lab/mocap-system-and-data. Modified: trimmed, retargeted, torso lean reduced. **The credit must stay visible in the game.**
- Walk, TiredWalk and TiredIdle motions: "Heavyset", "Depressed" and "Drunk" from the 100STYLE dataset by Ian Mason, CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/), https://zenodo.org/records/8127870. Modified: one cycle, retargeted. **The credit must stay visible in the game.**
- Training dummy (model, reactions, fall; recoloured), fist pose, JumpStart, JumpLand, Super, CrouchIdle and CrouchWalk motions: Universal Animation Library by Quaternius, CC0.
- three.js, MIT. supabase-js (`lib/supabase.js`), MIT. HUD icons: Lucide, ISC.

- Boxer in the game (`models/boxer.glb`): Sports_Male_01 from Microsoft Rocketbox, MIT, see `models/LICENSE-Microsoft-Rocketbox.md`; modified (gloves, shorts, boots). Reactions and fall: Quaternius, CC0. Guard, punches, block and step back: ACCAD, CC BY 3.0. Walk, side steps and tired stance: 100STYLE by Ian Mason, CC BY 4.0. Same links and changes as above.
- Hero HitHead, HitChest and Fall: Quaternius, CC0.
- Unused earlier version (`models/boxer-training.glb`), appearance: Grab3D Boxer, CC0 1.0, https://grab3d.com/models/characters/boxer/; modified (head, gloves, re-rigging and mesh simplification). Training reactions and skeleton remain Quaternius, CC0.
- Street scene at the Centru stop (`square.js`): drawn in code; press and social-media photos were looked at for reference only, no photo is used in the game.
- City layout (`square-data.js`): © OpenStreetMap contributors, ODbL 1.0 (https://www.openstreetmap.org/copyright). `square-data.js` is available under the same licence. **The credit must stay visible in the game.**
- Buildings, trees and textures of the square (`square.js`): original, drawn in code. Looked at for reference only, no photo is used in the game: Wikimedia Commons, "Teatrul Vasile Alecsandri, Bălți", "Panorama Centru Bălți", "Havuz Piața Alecsandri, BL", "Ziua orașului Bălți 2013, 3", "11.01.2015 - panoramio (12)", "Unic, BL".
- Later state of the square (abandoned UNIC frame, repaired fountain, glass tower, service centre, T-34 memorial, theatre roof) was modelled by looking at press and Commons photos of 2017–2026: "Tank T34 Monument in Balti" (photobank.md, Wikimedia Commons), esp.md, ziar.md / ADR Nord, tvn.md (UNIC, December 2025), photos found through Yandex Images and Google Maps (Patria, North tower, shops, Eternal Flame, Bomba, Bonus), balti.md and must-see.top (city hall, Stephen the Great monument, bell tower). Park, Vysotsky memorial, Oliva, Gogol lyceum and Central Market: photos by esp.md, photobank.md and Yandex Maps users, looked at only. Shop names are written in plain lettering, no logos are copied. None of these photos is used in the game.
- Ground and wall textures (`textures/`): Poly Haven, CC0 (https://polyhaven.com): Brick Pavement 03, Concrete Pavement, Asphalt 04, Leafy Grass, White Sandstone Bricks 03, Sandstone Blocks 08, Concrete Wall 008, Plastered Wall, Corrugated Iron 02. Recoloured to colours measured on photos of Bălți; the photos themselves are not in the game.
- Passers-by (`models/people/`): 12 adult avatars with walk and idle motions from Microsoft Rocketbox, MIT, see `models/LICENSE-Microsoft-Rocketbox.md`; simplified (fewer triangles, 22 bones, one texture each).
- Walking network (`walk-data.js`) is derived from the OpenStreetMap layout above, ODbL 1.0.
- Car (`models/cars/vaz2107.glb`): "Old Car - VAZ 2107" (https://sketchfab.com/3d-models/old-car-vaz-2107-91270dab9d1a47c7ba7ffaaf8c8b0beb) by Arkady Gribachev (prephonat), CC BY 4.0 (http://creativecommons.org/licenses/by/4.0/). Changed: wheels separated, fewer triangles, smaller textures, number plates replaced with an invented Bălți one (BL SN 107).
- Car physics: DrivePhysicsLab 0.2.0-rc.2 (https://github.com/WIKKIwk/DrivePhysicsLab), MIT, © 2026 WIKKIwk, with Rapier 3D, Apache-2.0, © Dimforge, both bundled in `lib/drive.js`; licence texts in `lib/LICENSE-drive.txt`.
- Steering limits, speed-dependent throttle and the generated engine sound in `car.js` are adapted from threejs_car_demo (https://github.com/cconsta1/threejs_car_demo), MIT License, © 2022 Chrysovalantis Constantinou. Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions: The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
- Playable characters (`models/persons/m1-m4, f1-f2`): Male_Adult_12, 17, 16, Delivery_Male_01, Female_Adult_08, 13 from Microsoft Rocketbox, MIT, converted by ch-bas/rocketbox-threejs (MIT); modified (two face shapes kept). `moves.glb`: the motions listed above, separated from the body.
- Sounds: `step*`, `hit*`, `soft*`, `click` from Kenney Impact Sounds and Interface Sounds, CC0. `city`, `dooropen`, `doorclose`, `swish*` from Oculus Audio Pack 1 (Meta-open-sound, https://github.com/facebookincubator/Meta-open-sound), CC BY 4.0, trimmed and converted to mp3.
- Ded Moroz (`models/santa.glb`): "Santa Claus" by Grab3D (https://grab3d.com/models/characters/santa-claus/), CC0, simplified; idle, talk and wave motions from Microsoft Rocketbox (MIT), retargeted. Sounds `pick`, `good`, `talk`: Kenney Interface Sounds, CC0.
- Ded Moroz voice (`ded_*`): generated with ElevenLabs, voice "Ivan Ivanovich - New Year Storyteller".
- Dogs (`models/animals/dog1.glb`, `dog2.glb`): Husky and Shiba Inu from Ultimate Animated Animals by Quaternius (https://quaternius.com), CC0, smoothed, one material.
- Pigeon (`models/animals/pigeon.glb`): "low poly 3d pigeon model" by mujtaba-io (https://opengameart.org/content/low-poly-3d-pigeon-model-rigged-animated-untextured), CC0; coloured, folded wings added.
- Sounds `bark*`: "Dog Barking (Mono)" by haeldb (https://opengameart.org/content/dog-barking-mono), CC0, cut into single barks. `wings*`: made from "bird_flap" of "Flap Splat Poo - Yo Frankie!" (https://opengameart.org/content/flap-splat-poo-yo-frankie), Blender Foundation, submitted by lamoot, CC BY 3.0, layered into a flock.
- Bus station district map: © OpenStreetMap contributors, ODbL 1.0 (road from the centre shortened). The mosaic on the bus station wall is an original drawing, not a copy of the real one.

## Работа таксиста
Цикл заказов и поиск маршрута по улицам сделаны по образцу [Driving in Soest 3D](https://github.com/Soest-Game-Developers/driving-in-soest-3d), MIT License, Copyright (c) 2026 leonardran.
MIT License

Copyright (c) 2026 leonardran

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.


## Скутер курьера
Modern Commuter Scooter (GLB прислан автором игры), перекрашен.

## Курьерский рюкзак
Foodpanda Bag, aliashasim (CGTrader, Royalty Free License), перекрашен.

## Поза водителя скутера
Driving_Loop, Universal Animation Library, Quaternius (CC0), https://quaternius.com/packs/universalanimationlibrary.html

## Пробное вождение (?drive=2)
Физика машины перенесена из игры «Северный округ», t1mpl (Sedoy Games, https://sedoy228sd.github.io/severny-okrug/), с разрешения автора. Файл lib/sevdrive.js.

## Оружие (?weapons=1)

- Pistol: "Service Pistol" from Poly Haven, CC0 (https://polyhaven.com/a/service_pistol); one variant kept, textures reduced.
- Weapon motions: Quaternius Universal Animation Library, CC0 (https://opengameart.org/content/universal-animation-library); retargeted to the hero skeleton.

## Приложение: машина
Физика ВАЗ 2107 в Godot-версии: Godot Easy Vehicle Physics (MIT), https://github.com/DAShoe1/Godot-Easy-Vehicle-Physics, см. `app/car/LICENSE-gevp.txt`.

- Визг шин и звук мотора: Shift (MIT, Kakoii Hito), app/car/LICENSE-shift.txt
- BMW E30: "Low Poly Car - BMW E30 1985 White" by ROH3D, CC BY 4.0, изменён (взята из демо Shift)
- Значки приборки car-wrench и gas-station-outline: Material Design Icons (Pictogrammers), Apache 2.0

- Punch button drawing: based on "Raised clenched fist" from Pixabay (Pixabay Content License).
