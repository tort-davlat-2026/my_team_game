#!/usr/bin/env bash
# Joriy branch (main) ustiga berilgan commit'ni birlashtiradi. "Avtomatik qo'shish" workflow'i ishlatadi.
# Eski tartibdan qolgan, o'chirilgan fayllar qaytib kelmaydi; boshqa to'qnashuv bo'lsa - xato bilan to'xtaydi.
# Foydalanish: birlashtir.sh <commit> <branch-nomi>
set -euo pipefail

ref="$1"
nom="$2"

# main'dan o'chirilgan fayllar (jurnal, eski hujjatlar, qo'riqchi, bot)
eski=(
  PROGRESS.md jurnal
  docs/TZ.md docs/BOSHLASH.md docs/tz docs/qonun docs/manba-kod
  .claude/hooks .claude/skills/jamoa-ishi .claude/ruxsat.json
  .github/CODEOWNERS .github/jamoa-bot .github/workflows/jamoa-bot.yml
)

if git merge-base --is-ancestor "$ref" HEAD; then
  echo "$nom: o'zgarishlar main'da allaqachon bor."
  exit 0
fi

# Qaysi eski yo'llar main'da yo'q - faqat o'shalarni tashlab yuboramiz
yoq=()
for yol in "${eski[@]}"; do
  git cat-file -e "HEAD:$yol" 2>/dev/null || yoq+=("$yol")
done
# settings.json: faqat eski qo'riqchi hook'lari yozilgan nusxa tashlanadi, yangisi qoladi
if ! git cat-file -e HEAD:.claude/settings.json 2>/dev/null &&
  git show "$ref:.claude/settings.json" 2>/dev/null | grep -qE 'jamoa-qorovul|sessiya-boshi'; then
  yoq+=(.claude/settings.json)
fi

# Conflict bo'lsa git merge xato kodi qaytaradi - pastda o'zimiz tekshiramiz
git merge --no-ff --no-commit "$ref" || true
if ! git rev-parse -q --verify MERGE_HEAD >/dev/null; then
  echo "::error::$nom ni birlashtirib bo'lmadi."
  exit 1
fi

if [ "${#yoq[@]}" -gt 0 ]; then
  git rm -r -f -q --ignore-unmatch -- "${yoq[@]}"
fi

toqnashuv="$(git diff --name-only --diff-filter=U)"
if [ -n "$toqnashuv" ]; then
  echo "::error::$nom main bilan to'qnashdi (conflict): $(echo "$toqnashuv" | tr '\n' ' ')"
  exit 1
fi

# GitHub Actions workflow fayllarini o'z tokeni bilan o'zgartira olmaydi
if [ -n "$(git diff --cached --name-only HEAD -- .github/workflows)" ]; then
  echo "::error::$nom .github/workflows fayllarini o'zgartiradi. Buni main'ga to'g'ridan-to'g'ri push qiling."
  exit 1
fi

git commit -q -m "Avtomatik: $nom main'ga qo'shildi"
echo "$nom birlashtirildi."
