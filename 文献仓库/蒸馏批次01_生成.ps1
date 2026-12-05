$root = 'c:\Users\Lenovo\Desktop\世界设计史1\COPYS\knowledge-distillation-workflow'
$docId = '2026-margolin-world-design-history-vol1-ch01'
$sourceFile = "02-sources/$docId/original.md"
$citation = '马格林. *世界设计史*：第一卷. 中文版. 江苏凤凰美术出版社, 出版年未载.'
$today = '2026-12-02'
$due = '2027-12-02'

function Q([string]$s) { '"' + ($s -replace '"', "'") + '"' }

$items = @(
    @{ id='P-04'; type='person'; dir='persons'; slug='louis-leakey'; zh='路易斯·利基'; en='Louis Leakey'; sub='scholar'; line='L37'; statement='20 世纪 30 年代在奥杜韦峡谷发现第一批奥杜韦工具。'; core=@('name_original|Louis Leakey','name_zh|路易斯·利基','occupation|考古学家、学者','contribution_scope|奥杜韦峡谷早期工具发现者') },
    @{ id='P-02'; type='person'; dir='persons'; slug='christopher-stringer'; zh='克里斯托弗·斯特林格'; en='Christopher Stringer'; sub='scholar'; line='L29'; statement='提出“走出非洲”理论；现代人类约 10 万年前起源于非洲。'; core=@('name_original|Christopher Stringer','name_zh|克里斯托弗·斯特林格','occupation|古人类学家','contribution_scope|“走出非洲”理论提出者') },
    @{ id='P-03'; type='person'; dir='persons'; slug='milford-wolpoff'; zh='米尔福德·沃尔波夫'; en='Milford Wolpoff'; sub='scholar'; line='L29'; statement='提出与“走出非洲”理论对抗的多地区进化论。'; core=@('name_original|Milford Wolpoff','name_zh|米尔福德·沃尔波夫','occupation|古人类学家','contribution_scope|多地区进化论提出者') },
    @{ id='P-08'; type='person'; dir='persons'; slug='daniel-wilson'; zh='丹尼尔·威尔逊'; en='Daniel Wilson, 1816-1892'; sub='scholar'; line='L65'; statement='以三时代系统在丹麦国家博物馆排列古器；1851 年发表专著，向英语读者介绍“史前”。'; core=@('name_original|Daniel Wilson','name_zh|丹尼尔·威尔逊','birth_death|1816-1892','occupation|考古学家、学者','contribution_scope|将“史前”一词引入英语世界；实践三时代体系') },
    @{ id='I-01'; type='institution'; dir='institutions'; slug='national-museum-of-denmark'; zh='丹麦国家博物馆'; en='National Museum of Denmark'; sub='museum'; line='L65'; statement='威尔逊在此模仿托姆森的古器排列方式，实践三时代体系。'; core=@('official_name|National Museum of Denmark','institution_type|博物馆','location|丹麦','associated_persons|丹尼尔·威尔逊、克里斯蒂安·托姆森') },
    @{ id='PL-01'; type='place'; dir='places'; slug='olduvai-gorge'; zh='奥杜韦峡谷'; en='Olduvai Gorge, Tanzania'; sub='archaeological_site'; line='L37'; statement='奥杜韦文化类型遗址；利基 1930 年代在此发现第一批工具。'; core=@('modern_name|Olduvai Gorge','spatial_scope|坦桑尼亚；东非大裂谷遗址','related_events|利基发现第一批奥杜韦工具') },
    @{ id='PL-14'; type='place'; dir='places'; slug='lascaux'; zh='拉斯科'; en='Lascaux, France'; sub='cave_site'; line='L89'; statement='旧石器时代晚期洞穴壁画遗址；约公元前 40000-10000 年。'; core=@('modern_name|Lascaux','spatial_scope|法国西南部；洞穴遗址','related_events|旧石器时代晚期洞穴壁画创作') },
    @{ id='PL-15'; type='place'; dir='places'; slug='altamira'; zh='阿尔塔米拉'; en='Altamira, Spain'; sub='cave_site'; line='L89'; statement='旧石器时代晚期洞穴壁画遗址。'; core=@('modern_name|Altamira','spatial_scope|西班牙北部；洞穴遗址','related_events|旧石器时代晚期洞穴壁画创作') },
    @{ id='PL-08'; type='place'; dir='places'; slug='mesopotamia'; zh='美索不达米亚'; en='Mesopotamia'; sub='region'; line='L25'; statement='约公元前 3200 年出现书写系统。'; core=@('modern_name|Mesopotamia','spatial_scope|西亚两河流域','related_events|书写系统在美索不达米亚出现') },
    @{ id='PL-07'; type='place'; dir='places'; slug='japan'; zh='日本'; en='Japan'; sub='country'; line='L83'; statement='绳文陶器分布地。'; core=@('modern_name|Japan','spatial_scope|东亚日本列岛','related_events|绳文陶器传统') },
    @{ id='W-01'; type='work'; dir='works'; slug='oldowan-chopper'; zh='奥杜韦砍斫器'; en='Oldowan chopper'; sub='tool'; line='L39, L49'; statement='玛卡龚杜雷（埃塞俄比亚）出土；用石锤击打岩心制成。'; core=@('title_original|Oldowan chopper','date|旧石器时代早期','medium|石','collection|玛卡龚杜雷（Melka Kunture，埃塞俄比亚）出土','visual_features|岩心砍斫；鳞片石切割') },
    @{ id='W-02'; type='work'; dir='works'; slug='acheulean-handaxe'; zh='阿舍利手斧'; en='Acheulean handaxe'; sub='tool'; line='L41, L53'; statement='公元前 50 万-30 万年；心形、锥形、卵形；两面对称加工。'; core=@('title_original|Acheulean handaxe','date|约公元前 50 万-30 万年','medium|石','visual_features|心形、锥形、卵形；两面对称加工') },
    @{ id='W-08'; type='work'; dir='works'; slug='jomon-pot'; zh='绳文陶罐'; en='Jomon pot'; sub='vessel'; line='L83, L80'; statement='早期绳文文化，约公元前 5000 年；陶制炊具；绳纹压印装饰。'; core=@('title_original|Jomon pot','date|约公元前 5000 年','medium|陶','collection|大英博物馆','visual_features|绳纹压印装饰；直立陶罐形态') },
    @{ id='W-09'; type='work'; dir='works'; slug='lascaux-cave-paintings'; zh='拉斯科洞窟壁画'; en='Lascaux cave paintings'; sub='rock_art'; line='L89'; statement='旧石器时代晚期；描绘鸟、动物与狩猎场景。'; core=@('title_original|Lascaux cave paintings','date|旧石器时代晚期','medium|洞穴岩壁绘画','visual_features|鸟、动物、狩猎场景') },
    @{ id='PUB-01'; type='publication'; dir='publications'; slug='the-transformations-of-man'; zh='《人类进化过程》'; en='The Transformations of Man'; sub='monograph'; line='L15'; statement='芒福德著；将早期文明活动视作文明表现，并区分文明与文化。'; core=@('title_original|The Transformations of Man','author|刘易斯·芒福德','core_arguments|早期文明活动是文明表现；文明与文化需要区分') },
    @{ id='T-01'; type='term'; dir='terms'; slug='design'; zh='设计'; en='design'; sub='concept_name'; line='L7-L11'; statement='本章核心术语；用来归纳工具制造及后世批量生产的设计活动。'; core=@('term_original|design','term_zh|设计','definition|用来归纳工具制造及后世批量生产的设计活动','scope_note|全书关键术语；定义争议见第 1 章 CON-02') },
    @{ id='T-02'; type='term'; dir='terms'; slug='prehistoric'; zh='史前'; en='prehistoric'; sub='period_term'; line='L13'; statement='与“原始”相关但已被重新理解；与“历史”相对。'; core=@('term_original|prehistoric','term_zh|史前','definition|与“历史”相对，指尚无语言痕迹或可解释生活方式之前的时期','scope_note|与“原始”相关但已被重新理解') },
    @{ id='T-07'; type='term'; dir='terms'; slug='homo-habilis'; zh='能人'; en='Homo habilis'; sub='species_term'; line='L7'; statement='生存在 260 万-170 万年前旧石器时代早期；最早工具制造者。'; core=@('term_original|Homo habilis','term_zh|能人','definition|生存在 260 万-170 万年前旧石器时代早期的最早工具制造者','scope_note|物种名，不是人物') },
    @{ id='T-11'; type='term'; dir='terms'; slug='handaxe'; zh='手斧'; en='handaxe'; sub='tool_type'; line='L41'; statement='心形、锥形、卵形；两面加工；阿舍利文化代表器物。'; core=@('term_original|handaxe','term_zh|手斧','definition|心形、锥形、卵形，两面加工的石制工具','scope_note|阿舍利文化代表器物；具体器物见第 1 章 W-02') },
    @{ id='T-10'; type='term'; dir='terms'; slug='mode-1-5'; zh='Mode 1-5'; en='Mode 1-5'; sub='classification'; line='L39-L63'; statement='石器工业五阶段：奥杜韦、阿舍利、莫斯特、奥瑞纳、细石器。'; core=@('term_original|Mode 1-5','term_zh|Mode 1-5','definition|石器工业五阶段分类：奥杜韦、阿舍利、莫斯特、奥瑞纳、细石器','scope_note|与奥杜韦、阿舍利、莫斯特、奥瑞纳文化对应') },
    @{ id='T-18'; type='term'; dir='terms'; slug='writing-system'; zh='书写系统'; en='writing system'; sub='communication_term'; line='L25'; statement='将意义分解为独立元素并灵活组织；约公元前 3200/1800/600 年出现。'; core=@('term_original|writing system','term_zh|书写系统','definition|将意义分解为独立元素并灵活组织的符号系统','scope_note|美索不达米亚约前 3200 年、中国约前 1800 年、中美洲约前 600 年出现') },
    @{ id='E-01'; type='event'; dir='events'; slug='leakeys-oldowan-discovery'; zh='利基发现第一批奥杜韦工具'; en="Leakey's Oldowan discovery"; sub='discovery'; line='L37'; statement='20 世纪 30 年代，路易斯·利基在奥杜韦峡谷发现第一批奥杜韦工具。'; core=@('date|20 世纪 30 年代','location|奥杜韦峡谷，坦桑尼亚','participants|路易斯·利基','result|确认奥杜韦文化石器工业') },
    @{ id='E-04'; type='event'; dir='events'; slug='emergence-of-writing-in-mesopotamia'; zh='书写系统在美索不达米亚出现'; en='emergence of writing in Mesopotamia'; sub='historical_occurrence'; line='L25'; statement='约公元前 3200 年，书写系统在美索不达米亚出现。'; core=@('date|约公元前 3200 年','location|美索不达米亚','result|最早书写系统之一出现') },
    @{ id='PR-01'; type='procedure'; dir='procedures'; slug='oldowan-hammerstone-knapping'; zh='奥杜韦石锤打制'; en='Oldowan hammerstone knapping'; sub='manufacturing'; line='L39'; statement='用球面石锤击打岩心，剥取薄鳞片石；鳞片石用于切割，岩心用于砍斫。'; core=@('action_name|Oldowan hammerstone knapping','steps|用球面石锤击打岩心；剥取薄鳞片石；分别使用鳞片石与岩心','inputs|岩心、石锤','outputs|砍斫器、鳞片石','constraints|以石击石；依赖石料可加工性') },
    @{ id='PR-02'; type='procedure'; dir='procedures'; slug='acheulean-bifacial-knapping'; zh='阿舍利两面打制'; en='Acheulean bifacial knapping'; sub='manufacturing'; line='L41-L43'; statement='石头两端对称加工；制作心形、锥形、卵形手斧；骨、鹿角、木材可作锤。'; core=@('action_name|Acheulean bifacial knapping','steps|对石核两面交替加工；修整边缘与对称形态','inputs|石核、骨锤、鹿角锤、木锤','outputs|手斧等两面器','constraints|需要预先设想成品形态与加工步骤') },
    @{ id='PR-09'; type='procedure'; dir='procedures'; slug='pottery-making'; zh='制陶'; en='pottery making'; sub='manufacturing'; line='L83'; statement='黏土制器；绳纹压印装饰；陶罐直立形态。原文未详述泥条盘筑，工序细节待补。'; core=@('action_name|pottery making','steps|以黏土成形；绳纹压印装饰；烧制成器','inputs|黏土、绳纹压印工具','outputs|陶罐、陶制炊具','constraints|原文未详述泥条盘筑等具体成形步骤') }
)

$utf8 = New-Object System.Text.UTF8Encoding($false)
$created = @()
foreach ($it in $items) {
    $dir = Join-Path $root ("04-knowledge/units/" + $it.dir)
    if (-not (Test-Path $dir)) { New-Item -ItemType Directory -Path $dir | Out-Null }
    $path = Join-Path $dir ($it.slug + '.md')
    $coreLines = ($it.core | ForEach-Object { $p = $_ -split '\|', 2; "- **$($p[0])**: $($p[1])" }) -join "`n"
    $heading = if ($it.type -eq 'term') { '## 定义' } else { '## 描述' }
    $body = @"
$heading

$($it.statement)（第 1 章，$($it.line)）

## 核心内容

$coreLines

## 在层级体系中的位置

- primary_domain: 未分配
- primary_dimension: 未分配
- primary_theme: 未分配
- topic_memberships: []
- role_in_theme: 未分配
- scope_note: 第 1 章试点批次；待层级审查

## 相关知识元

- 候选关系见 `文献仓库/第1章知识元分类.md`；本批次暂不写正式 relation。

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
title: $(Q("$($it.zh)（$($it.en)）"))
name_en: $(Q($it.en))
type: $($it.type)
sub_type: $($it.sub)
sources:
  - citation: $(Q($citation))
    location: $(Q("第 1 章《史前时代》，$($it.line)"))
    evidence_ref:
      doc_id: "$docId"
      source_file: "$sourceFile"
      chapter_id: "ch01"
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
    [System.IO.File]::WriteAllText($path, ($front + "`n" + $body), $utf8)
    $created += "$($it.id)`t$($it.type)`t$($it.slug)"
}
$created | ForEach-Object { $_ }
"count=$($created.Count)"
