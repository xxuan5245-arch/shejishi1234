$root = 'c:\Users\Lenovo\Desktop\世界设计史1\COPYS\knowledge-distillation-workflow'
$ledger = 'c:\Users\Lenovo\Desktop\世界设计史1\文献仓库\前置材料知识元分类.md'
$docId = '2026-margolin-world-design-history-vol1-frontmatter'
$citation = '马格林. *世界设计史*：第一卷. 中文版. 江苏凤凰美术出版社, 出版年未载.'
$today = '2026-12-03'
$due = '2027-12-03'

$typeMap = @{ 'P'='person'; 'I'='institution'; 'PL'='place'; 'B'='place'; 'PUB'='publication'; 'T'='term'; 'E'='event'; 'PR'='procedure' }
$dirMap = @{ 'person'='persons'; 'institution'='institutions'; 'place'='places'; 'work'='works'; 'publication'='publications'; 'term'='terms'; 'event'='events'; 'procedure'='procedures' }
$nameMap = @{
    'P-01'='Li Yanzu'; 'P-02'='Liu Guanzhong'; 'P-03'='Wang Mingzhi'; 'P-04'='Wang Shouzhi'; 'P-05'='He Renke';
    'I-01'='Chinese National Academy of Arts'; 'I-02'='Central Academy of Arts and Design'; 'I-03'='China Industrial Art Association';
    'I-04'='Stuttgart State Academy of Art and Design'; 'I-05'='University of Tsukuba, School of Art and Design';
    'I-06'='Wuxi Institute of Light Industry'; 'I-07'='Guangzhou Academy of Fine Arts'; 'I-08'='Hunan University School of Design';
    'I-09'='Renmin University of China Press'; 'I-10'='China Architecture and Building Press'; 'I-11'='Jiangsu Phoenix Fine Arts Publishing House';
    'PUB-01'='China Art Newspaper'; 'PUB-02'='The Culture of Design: Selected Papers on Industrial Design';
    'PUB-05'='History of Modern World Design'; 'PUB-06'='History of Modern World Graphic Design';
    'PUB-07'='History of World Fashion'; 'PUB-08'='History of Industrial Design'; 'PUB-10'='Design Culture'
}

function Q([string]$s) { '"' + ($s -replace '"', "'") + '"' }
function Slug([string]$s) {
    $x = $s
    $x = $x -replace '（[^）]*）', ''
    $x = $x -replace '\([^)]*\)', ''
    $x = $x -replace ',?\s*fig\.?\s*[0-9.]+.*$', ''
    $x = $x.ToLowerInvariant()
    $x = $x -replace '[áàâäãåā]', 'a'
    $x = $x -replace '[éèêëē]', 'e'
    $x = $x -replace '[íìîïī]', 'i'
    $x = $x -replace '[óòôöõō]', 'o'
    $x = $x -replace '[úùûüū]', 'u'
    $x = $x -replace 'ç', 'c'
    $x = $x -replace 'ñ', 'n'
    $x = $x -replace '[^a-z0-9]+', '-'
    $x = $x.Trim('-')
    if ($x.Length -gt 70) { $x = $x.Substring(0, 70).Trim('-') }
    return $x
}

$existing = @{}
Get-ChildItem (Join-Path $root '04-knowledge/units') -Recurse -Filter '*.md' | ForEach-Object { $existing[$_.BaseName] = $_.FullName }
$created = @(); $routing = @(); $batchSlugs = @{}
foreach ($line in Get-Content $ledger -Encoding UTF8) {
    if ($line -notmatch '^\| (P|I|PL|B|PUB|T|E|PR|CUL|CON|F)-[0-9]+ \|') { continue }
    $c = $line -split '\|'; if ($c.Count -lt 9) { continue }
    $id = $c[1].Trim(); $code = ($id -split '-')[0]
    $status = $c[7].Trim(); if ($status -ne 'admit') { $routing += [pscustomobject]@{候选ID=$id;类型=$code;名称=$c[2].Trim();动作='pending';原因='非 admit'}; continue }
    $type = $typeMap[$code]
    if (-not $type) { $routing += [pscustomobject]@{候选ID=$id;类型=$code;名称=$c[2].Trim();动作='backlog';原因='非 8 类'}; continue }
    $zh=$c[2].Trim(); $enRaw=$c[3].Trim(); $sub=$c[4].Trim(); $ev=$c[5].Trim(); $stmt=$c[6].Trim(); $note=$c[8].Trim()
    $en = $enRaw -replace ',?\s*fig\.?\s*[0-9.]+.*$', ''
    if ($nameMap.ContainsKey($id)) { $en = $nameMap[$id] }
    $slug = Slug $en
    if (-not $slug) { throw "empty slug: $id" }
    if ($existing.ContainsKey($slug) -or $batchSlugs.ContainsKey($slug)) { $routing += [pscustomobject]@{候选ID=$id;类型=$code;名称=$zh;动作='skip';原因="已有 slug: $slug"}; continue }
    $batchSlugs[$slug]=$true
    $sourceFile = 'preface.md'; $chapterId = 'preface'; $locPrefix = '主编序/作者序'
    if ($ev -like '总*') { $sourceFile='general-introduction.md'; $chapterId='general-introduction'; $locPrefix='总论' }
    elseif ($ev -like '附*') { $sourceFile='personal-note.md'; $chapterId='personal-note'; $locPrefix='个人附记' }
    $dir = Join-Path $root ("04-knowledge/units/" + $dirMap[$type]); if (-not(Test-Path $dir)){New-Item -ItemType Directory -Path $dir | Out-Null}
    $path = Join-Path $dir ($slug+'.md')
    $core=@()
    switch ($type) {
        'person' { $core += "name_original|$en"; $core += "name_zh|$zh"; $core += "occupation|$sub"; $core += "contribution_scope|$stmt" }
        'institution' { $core += "official_name|$en"; $core += "institution_type|$sub"; $core += "description|$stmt"; if($note -and $note -ne '—'){$core += "note|$note"} }
        'place' { $core += "modern_name|$en"; $core += "spatial_scope|$stmt"; if($note -and $note -ne '—'){$core += "scope_note|$note"} }
        'publication' { $core += "title_original|$en"; $core += "core_arguments|$stmt" }
        'term' { $core += "term_original|$en"; $core += "term_zh|$zh"; $core += "definition|$stmt"; if($note -and $note -ne '—'){$core += "scope_note|$note"} }
        'event' { $core += "description|$stmt"; if($note -and $note -ne '—'){$core += "note|$note"} }
        'procedure' { $core += "action_name|$en"; $core += "steps|$stmt"; if($note -and $note -ne '—'){$core += "note|$note"} }
    }
    $coreLines = ($core | ForEach-Object { $p=$_ -split '\|',2; "- **$($p[0])**: $($p[1])" }) -join "`n"
    $heading = if($type -eq 'term'){'## 定义'}else{'## 描述'}
    $body = @"
$heading

$stmt（$locPrefix，$ev）

## 核心内容

$coreLines

## 在层级体系中的位置

- primary_domain: 未分配
- primary_dimension: 未分配
- primary_theme: 未分配
- topic_memberships: []
- role_in_theme: 未分配
- scope_note: 前置材料批次；待层级审查

## 相关知识元

- 候选关系见 `文献仓库/前置材料知识元分类.md`；本批次暂不写正式 relation。

## 验证状态

- evidence_status: source_backed
- verification_level: 未定
- last_verified: $today
- limits: 单一中文译本；未做外部核验。

## 参考文献

1. $citation
"@
    $front = @"
---
title: $(Q("$zh（$en）"))
name_en: $(Q($en))
type: $type
sub_type: $sub
sources:
  - citation: $(Q($citation))
    location: $(Q("$locPrefix，$ev"))
    evidence_ref:
      doc_id: "$docId"
      source_file: "02-sources/$docId/$sourceFile"
      chapter_id: "$chapterId"
      chunk_id: null
created: $today
updated: $today
confidence: medium
consensus: tentative
source_count: 1
last_verified: $today
review_due: $due
version: 1
evidence_status: source_backed
---
"@
    [System.IO.File]::WriteAllText($path, ($front+"`n"+$body), (New-Object System.Text.UTF8Encoding($false)))
    $created += [pscustomobject]@{候选ID=$id;类型=$type;名称=$zh;英文=$en;文件=$slug;依据=$ev}
    $routing += [pscustomobject]@{候选ID=$id;类型=$code;名称=$zh;动作='create';原因='8 类落盘'}
}
$created | Export-Csv 'c:\Users\Lenovo\Desktop\世界设计史1\文献仓库\蒸馏批次21_清单.csv' -NoTypeInformation -Encoding UTF8
$routing | Export-Csv 'c:\Users\Lenovo\Desktop\世界设计史1\文献仓库\蒸馏批次21_路由清单.csv' -NoTypeInformation -Encoding UTF8
"created=$($created.Count)"; "routing=$($routing.Count)"
