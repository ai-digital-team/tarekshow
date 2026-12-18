# المنصّة مع تركي العجمة: صفحة الحلقات

صفحة واحدة (`index.html`) بتعرض كل حلقات البلاي ليست من قناة رياضة ثمانية الرسمية بمشغّل يوتيوب الرسمي، فالمشاهدات بتتحسب للقناة.

- `episodes.json`: الحلقات (الرقم، الكود، العنوان، المدة، المشاهدات، التاريخ). الصفحة بتقرا منه.
- `assets/`: البوستر، صورة المشاركة، الأيقونة.
- `tools/update_episodes.py`: بيحدّث `episodes.json`. مع `YOUTUBE_API_KEY` بيجيب البلاي ليست كلها بالمدة والمشاهدات.
- `.github/workflows/update.yml`: بيشغّل التحديث كل 6 ساعات لما الفولدر ده يبقى ريبو لوحده على GitHub Pages، ومحتاج سر اسمه `YOUTUBE_API_KEY`.

لينك حلقة معيّنة: `#e98`، ومن دقيقة معيّنة: `#e98-t600`.

## الموقع (عدة صفحات): منفصل عن الصفحة الأصلية
- الصفحة الأصلية (صفحة واحدة): `index.html` على الرابط https://ai-digital-team.github.io/almanassa/
- الموقع متعدد الصفحات داخل مجلد `site/` على الرابط https://ai-digital-team.github.io/almanassa/site/
- يُبنى من `episodes.json` بالأمر: `python3 tools/build.py`
- التصميم والسكربت في `site/assets/site.css` و `site/assets/app.js`.
