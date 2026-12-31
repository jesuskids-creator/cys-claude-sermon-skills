"""개역한글(1961) 원본 JSON을 앱용 권별 파일로 변환한다. 본문 글자는 고치지 않는다.

원본: https://github.com/bluesaurel/Korean-Bible-1961-KRV (bible_1961_krv.json)
사용: python3 scripts/build-bible.py <bible_1961_krv.json>
출력: src/data/bible/NN.json = [장][절] 문자열, src/data/books.json, src/data/load.ts

원본은 여러 절이 합쳐 번역된 곳에 같은 본문을 절마다 되풀이해 둔다.
앞 절에만 본문을 남기고 나머지는 ""로 두면 화면에서 "1-3"처럼 묶어 보여 준다.
"""
import json, pathlib, sys

BOOKS = """Genesis 창세기 창|Exodus 출애굽기 출|Leviticus 레위기 레|Numbers 민수기 민|Deuteronomy 신명기 신|Joshua 여호수아 수|Judges 사사기 삿|Ruth 룻기 룻|1Samuel 사무엘상 삼상|2Samuel 사무엘하 삼하|1Kings 열왕기상 왕상|2Kings 열왕기하 왕하|1Chronicles 역대상 대상|2Chronicles 역대하 대하|Ezra 에스라 스|Nehemiah 느헤미야 느|Esther 에스더 에|Job 욥기 욥|Psalms 시편 시|Proverbs 잠언 잠|Ecclesiastes 전도서 전|SongofSolomon 아가 아|Isaiah 이사야 사|Jeremiah 예레미야 렘|Lamentations 예레미야애가 애|Ezekiel 에스겔 겔|Daniel 다니엘 단|Hosea 호세아 호|Joel 요엘 욜|Amos 아모스 암|Obadiah 오바댜 옵|Jonah 요나 욘|Micah 미가 미|Nahum 나훔 나|Habakkuk 하박국 합|Zephaniah 스바냐 습|Haggai 학개 학|Zechariah 스가랴 슥|Malachi 말라기 말|Matthew 마태복음 마|Mark 마가복음 막|Luke 누가복음 눅|John 요한복음 요|Acts 사도행전 행|Romans 로마서 롬|1Corinthians 고린도전서 고전|2Corinthians 고린도후서 고후|Galatians 갈라디아서 갈|Ephesians 에베소서 엡|Philippians 빌립보서 빌|Colossians 골로새서 골|1Thessalonians 데살로니가전서 살전|2Thessalonians 데살로니가후서 살후|1Timothy 디모데전서 딤전|2Timothy 디모데후서 딤후|Titus 디도서 딛|Philemon 빌레몬서 몬|Hebrews 히브리서 히|James 야고보서 약|1Peter 베드로전서 벧전|2Peter 베드로후서 벧후|1John 요한일서 요일|2John 요한이서 요이|3John 요한삼서 요삼|Jude 유다서 유|Revelation 요한계시록 계"""

root = pathlib.Path(__file__).resolve().parent.parent / "src/data"
src = {b["book"]: b for b in json.load(open(sys.argv[1], encoding="utf-8"))}
books, total, merged = [], 0, []
for i, row in enumerate(BOOKS.split("|"), 1):
    en, name, abbr = row.split()
    chapters = []
    for ci, c in enumerate(src[en]["chapters"], 1):
        assert c["chapter"] == ci
        raw = [v["text"] for v in c["verses"]]
        assert [v["verse"] for v in c["verses"]] == list(range(1, len(raw) + 1)) and all(raw)
        out = []
        for vi, t in enumerate(raw):
            dup = vi > 0 and t == raw[vi - 1] and t != "(없음)"
            if dup:
                merged.append(f"{abbr} {ci}:{vi + 1}")
            out.append("" if dup else t)
        chapters.append(out)
        total += len(out)
    (root / "bible" / f"{i:02d}.json").write_text(json.dumps(chapters, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    books.append({"name": name, "abbr": abbr, "verses": [len(c) for c in chapters]})
assert (len(books), sum(len(b["verses"]) for b in books), total) == (66, 1189, 31102)
(root / "books.json").write_text(json.dumps(books, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
(root / "load.ts").write_text(
    "// scripts/build-bible.py 가 만든 파일. 권을 처음 열 때만 읽도록 함수로 감싼다.\n"
    "const load: (() => string[][])[] = [\n"
    + "".join(f"  () => require('./bible/{i:02d}.json'),\n" for i in range(1, 67))
    + "];\nexport default load;\n", encoding="utf-8")
print("합쳐 번역된 절", len(merged), merged)
