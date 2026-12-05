$dir = 'c:\Users\Lenovo\Desktop\世界设计史1\文献仓库'
$files = Get-ChildItem $dir -Filter '*知识元分类.md' | Where-Object { $_.Name -match '^(第\d+章|前置材料)' }
$done = @('P-04','P-02','P-03','P-08','I-01','PL-01','PL-14','PL-15','PL-08','PL-07','W-01','W-02','W-08','W-09','PUB-01','T-01','T-02','T-07','T-11','T-10','T-18','E-01','E-04','PR-01','PR-02','PR-09')
$typeMap = @{
    'P'='person'; 'F'='family'; 'I'='institution'; 'PE'='political-entity';
    'CUL'='culture'; 'C'='culture'; 'CIV'='civilization'; 'PL'='place'; 'B'='building'; 'W'='work';
    'PUB'='publication'; 'A'='archive'; 'T'='term'; 'CON'='concept';
    'E'='event'; 'PR'='procedure'
}
$storageMap = @{
    'person'='person'; 'institution'='institution'; 'place'='place';
    'work'='work'; 'publication'='publication'; 'term'='term';
    'event'='event'; 'procedure'='procedure'; 'building'='place'
}
$rows = @()
foreach ($f in $files) {
    $isFront = $f.Name -like '前置材料*'
    $chapterNo = 0
    if (-not $isFront) {
        $chapterNo = [int]([regex]::Match($f.Name, '第(\d+)章').Groups[1].Value)
    }
    $content = Get-Content $f.FullName -Encoding UTF8
    foreach ($line in $content) {
        if ($line -notmatch '^\| (CIV|CON|CUL|C|P|F|I|PE|PL|B|W|PUB|A|T|E|PR)-[0-9]+ \|') { continue }
        $c = $line -split '\|'
        if ($c.Count -lt 9) { continue }
        $id = $c[1].Trim()
        $code = ($id -split '-')[0]
        $type15 = $typeMap[$code]
        if (-not $type15) { continue }
        $storage = $storageMap[$type15]
        if ($storage) { $route = 'KU' }
        elseif ($type15 -eq 'culture' -or $type15 -eq 'concept') { $route = 'term_or_claim' }
        elseif ($type15 -eq 'archive') { $route = 'publication_or_backlog' }
        else { $route = 'structure_or_backlog' }
        $isDone = if ((-not $isFront) -and $chapterNo -eq 1 -and ($done -contains $id)) { 'Y' } else { 'N' }
        if ($isDone -eq 'Y') { $batch = 'B01' }
        elseif ($isFront) { $batch = 'B21' }
        elseif ($chapterNo -eq 1) { $batch = 'B02' }
        else { $batch = 'B' + ('{0:D2}' -f ($chapterNo + 1)) }
        $rows += [pscustomobject]@{
            批次 = $batch
            来源 = $f.BaseName
            候选ID = $id
            '15类' = $type15
            名称 = $c[2].Trim()
            英文 = $c[3].Trim()
            子类 = $c[4].Trim()
            依据 = $c[5].Trim()
            陈述 = $c[6].Trim()
            状态 = $c[7].Trim()
            '8类落盘' = $storage
            路径 = $route
            已落盘 = $isDone
        }
    }
}
$rows | Export-Csv (Join-Path $dir '蒸馏队列.csv') -NoTypeInformation -Encoding UTF8
"rows=$($rows.Count)"
$rows | Group-Object 8类落盘 | ForEach-Object { "$($_.Name)=$($_.Count)" }
$rows | Group-Object 已落盘 | ForEach-Object { "done_$($_.Name)=$($_.Count)" }
