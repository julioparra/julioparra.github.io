#!/usr/bin/env bash
# Build in an empty private directory, outside Jekyll's checkout.
set -euo pipefail
umask 077
source_dir=$(cd "$1" && pwd -P)
output=$2
build_dir=$(mktemp -d)
trap 'rm -rf -- "$build_dir"' EXIT
if git -C "$source_dir" ls-files --stage | grep -E '^(120000|160000) ' >/dev/null; then
  echo 'The CV must contain ordinary files only.' >&2
  exit 1
fi
git -C "$source_dir" checkout-index --all --prefix="$build_dir/"
export SOURCE_DATE_EPOCH="$(git -C "$source_dir" log -1 --format=%ct)"
export TZ=UTC FORCE_SOURCE_DATE=1 openin_any=p openout_any=p
(
  cd "$build_dir"
  test -s cv-metrics.tex
  grep -Fq '\input{cv-metrics.tex}' main.tex
  test -s cv-talks.tex
  grep -Fq '\input{cv-talks.tex}' main.tex
  for pass in 1 2; do
    if ! pdflatex -no-shell-escape -halt-on-error -interaction=nonstopmode \
      -jobname=main '\pdftrailerid{}\input{main.tex}' >compile.log 2>&1; then
      echo 'CV compilation failed. Check main.tex in Overleaf.' >&2
      exit 1
    fi
  done
  pdftotext -layout main.pdf checked.txt
  grep -Fq 'Julio Parra-Martinez' checked.txt
  citations=$(sed -n 's/^.*{\\CVCitations}{\([0-9][0-9]*+\)}$/\1/p' cv-metrics.tex)
  test -n "$citations"
  grep -Fq "$citations" checked.txt
  for macro in CVTotalTalks CVConferenceTalks CVSeminarsAndColloquia; do
    count=$(sed -n "s/^.*{\\\\$macro}{\([0-9][0-9]*\)}$/\1/p" cv-talks.tex)
    test -n "$count"
    grep -Fwq "$count" checked.txt
  done
)
cp "$build_dir/main.pdf" "$output"
