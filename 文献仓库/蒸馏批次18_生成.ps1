$root = 'c:\Users\Lenovo\Desktop\世界设计史1\COPYS\knowledge-distillation-workflow'
$ledger = 'c:\Users\Lenovo\Desktop\世界设计史1\文献仓库\第18章知识元分类.md'
$docId = '2026-margolin-world-design-history-vol1-ch18'
$sourceFile = "02-sources/$docId/original.md"
$citation = '马格林. *世界设计史*：第一卷. 中文版. 江苏凤凰美术出版社, 出版年未载.'
$today = '2026-12-02'
$due = '2027-12-02'

$typeMap = @{ 'P'='person'; 'I'='institution'; 'PL'='place'; 'B'='place'; 'W'='work'; 'PUB'='publication'; 'T'='term'; 'CUL'='term'; 'E'='event'; 'PR'='procedure' }
$dirMap = @{ 'person'='persons'; 'institution'='institutions'; 'place'='places'; 'work'='works'; 'publication'='publications'; 'term'='terms'; 'event'='events'; 'procedure'='procedures' }

$skipIds = @('I-12','CUL-03','CUL-13','PL-01','PL-05','PL-06','PL-07','PL-08','PL-10','PL-11','PL-12','PL-13','PL-14','PL-15','PL-16','B-02','B-03','PR-02')
$slugOverrides = @{
    'CUL-01'='avant-garde-culture'
    'CUL-06'='orphism-culture'
    'PUB-30'='cabaret-voltaire-magazine'
    'PUB-31'='dada-magazine'
    'E-07'='technical-manifesto-published'
    'W-21'='pigeon-and-fountain-calligramme'
}
$nameOverrides = @{
    'W-21'='Pigeon and Fountain calligramme'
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
    $x = $x -replace 'č', 'c'
    $x = $x -replace 'š', 's'
    $x = $x -replace 'ž', 'z'
    $x = $x -replace 'ř', 'r'
    $x = $x -replace 'ě', 'e'
    $x = $x -replace 'ů', 'u'
    $x = $x -replace 'ł', 'l'
    $x = $x -replace 'ń', 'n'
    $x = $x -replace 'ş', 's'
    $x = $x -replace 'ğ', 'g'
    $x = $x -replace 'ı', 'i'
    $x = $x -replace 'ß', 'ss'
    $x = $x -replace '[^a-z0-9]+', '-'
    $x = $x.Trim('-')
    if ($x.Length -gt 70) { $x = $x.Substring(0, 70).Trim('-') }
    return $x
}

$existing = @{}
Get-ChildItem (Join-Path $root '04-knowledge/units') -Recurse -Filter '*.md' | ForEach-Object { $existing[$_.BaseName] = $_.FullName }

$created = @()
$routing = @()
$batchSlugs = @{}
$lines = Get-Content $ledger -Encoding UTF8
foreach ($line in $lines) {
    if ($line -notmatch '^\| (P|I|PL|B|W|PUB|T|CUL|E|PR|PE|CIV|CON|A|F|CL)-[0-9]+ \|') { continue }
    $c = $line -split '\|'
    if ($c.Count -lt 9) { continue }
    $id = $c[1].Trim()
    $code = ($id -split '-')[0]
    if ($code -eq 'CL') { continue }
    $status = $c[7].Trim()
    $zh = $c[2].Trim()
    $enRaw = $c[3].Trim()
    $sub = $c[4].Trim()
    $ev = $c[5].Trim()
    $stmt = $c[6].Trim()
    $note = $c[8].Trim()

    if ($status -eq 'pending') {
        $routing += [pscustomobject]@{候选ID=$id; 类型=$code; 名称=$zh; 英文=$enRaw; 动作='pending'; 原因='来源未定'}
        continue
    }
    if ($skipIds -contains $id) {
        $routing += [pscustomobject]@{候选ID=$id; 类型=$code; 名称=$zh; 英文=$enRaw; 动作='skip'; 原因='已有卡或通用类去重'}
        continue
    }
    $type = $typeMap[$code]
    if (-not $type) {
        $routing += [pscustomobject]@{候选ID=$id; 类型=$code; 名称=$zh; 英文=$enRaw; 动作='backlog'; 原因='无 8 类存储目录'}
        continue
    }

    $en = $enRaw -replace ',?\s*fig\.?\s*[0-9.]+.*$', ''
    if ($nameOverrides.ContainsKey($id)) { $en = $nameOverrides[$id] }
    $slug = if ($slugOverrides.ContainsKey($id)) { $slugOverrides[$id] } else { Slug $enRaw }
    if (-not $slug) { throw "empty slug: $id" }
    if ($existing.ContainsKey($slug) -or $batchSlugs.ContainsKey($slug)) {
        throw "unresolved slug collision: $id -> $slug"
    }
    $batchSlugs[$slug] = $true
    $dir = Join-Path $root ("04-knowledge/units/" + $dirMap[$type])
    if (-not (Test-Path $dir)) { New-Item -ItemType Directory -Path $dir | Out-Null }
    $path = Join-Path $dir ($slug + '.md')

    $core = @()
    switch ($type) {
        'person' {
            $core += "name_original|$en"
            $core += "name_zh|$zh"
            $core += "occupation|$sub"
            $core += "contribution_scope|$stmt"
        }
        'institution' {
            $core += "official_name|$en"
            $core += "institution_type|$sub"
            $core += "description|$stmt"
            if ($note -and $note -ne '—') { $core += "note|$note" }
        }
        'place' {
            $core += "modern_name|$en"
            $core += "spatial_scope|$stmt"
            if ($note -and $note -ne '—') { $core += "scope_note|$note" }
        }
        'work' {
            $core += "title_original|$en"
            $core += "description|$stmt"
            if ($note -and $note -ne '—') { $core += "note|$note" }
        }
        'publication' {
            $core += "title_original|$en"
            $core += "core_arguments|$stmt"
        }
        'term' {
            $core += "term_original|$en"
            $core += "term_zh|$zh"
            $core += "definition|$stmt"
            $scope = if ($code -eq 'CUL') { "文化分类（$sub）" } elseif ($note -and $note -ne '—') { $note } else { $null }
            if ($scope) { $core += "scope_note|$scope" }
        }
        'event' {
            $core += "description|$stmt"
            if ($note -and $note -ne '—') { $core += "note|$note" }
        }
        'procedure' {
            $core += "action_name|$en"
            $core += "steps|$stmt"
            if ($note -and $note -ne '—') { $core += "note|$note" }
        }
    }
    $coreLines = ($core | ForEach-Object { $p = $_ -split '\|', 2; "- **$($p[0])**: $($p[1])" }) -join "`n"
    $heading = if ($type -eq 'term') { '## 定义' } else { '## 描述' }
    $body = @"
$heading

$stmt（第 18 章，$ev）

## 核心内容

$coreLines

## 在层级体系中的位置

- primary_domain: 未分配
- primary_dimension: 未分配
- primary_theme: 未分配
- topic_memberships: []
- role_in_theme: 未分配
- scope_note: 第 18 章批次；待层级审查

## 相关知识元

- 候选关系见 `文献仓库/第18章知识元分类.md`；本批次暂不写正式 relation。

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
    location: $(Q("第 18 章《先锋派的艺术与文学》，$ev"))
    evidence_ref:
      doc_id: "$docId"
      source_file: "$sourceFile"
      chapter_id: "ch18"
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
    [System.IO.File]::WriteAllText($path, ($front + "`n" + $body), (New-Object System.Text.UTF8Encoding($false)))
    $created += [pscustomobject]@{ 候选ID=$id; 类型=$type; 子类=$sub; 名称=$zh; 英文=$en; 文件=$slug; 依据=$ev }
    $routing += [pscustomobject]@{候选ID=$id; 类型=$code; 名称=$zh; 英文=$enRaw; 动作='create'; 原因='8 类落盘'}
}

$created | Export-Csv 'c:\Users\Lenovo\Desktop\世界设计史1\文献仓库\蒸馏批次18_清单.csv' -NoTypeInformation -Encoding UTF8
$routing | Export-Csv 'c:\Users\Lenovo\Desktop\世界设计史1\文献仓库\蒸馏批次18_路由清单.csv' -NoTypeInformation -Encoding UTF8
"created=$($created.Count)"
"routing=$($routing.Count)"
$routing | Group-Object 动作 | ForEach-Object { "$($_.Name)=$($_.Count)" }
