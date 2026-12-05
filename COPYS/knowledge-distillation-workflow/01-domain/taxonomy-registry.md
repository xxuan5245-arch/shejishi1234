# Taxonomy Registry — 类型体系成长注册表 v5.0

本文件定义当前领域知识库的知识元类型注册规则。

## 一、设计原则

1. **基础类型先行**：15 类 knowledge unit，4 类 structure node；Cluster 属于发现候选，不是结构类型。
2. **发现优先于预设**：新类型必须来自摄入、查询、审查中的反复结构性需求。
3. **类型晋升有证据**：候选类型必须证明现有类型无法清晰表达其语义角色。
4. **迁移可恢复**：新增、合并、弃用类型须保留映射记录（见 taxonomy-migration-map.json）。
5. **领域可替换**：不同垂直领域可扩展不同类型，但共享同一套生命周期和审查协议。
6. **知识种类优先于对象种类**：术语、观念、工序、事件先于集体、地点、建筑、作品、文本、人物判定。

## 二、Knowledge Units（15 类基础类型）

| # | 目录 | type | 角色 | 判定要点 |
|---|------|------|------|---------|
| 1 | `persons/` | `person` | 人物 | 可指认到单个自然人 |
| 2 | `families/` | `family` | 家族 | 成员资格由血缘、婚姻或收养决定 |
| 3 | `institutions/` | `institution` | 机构 | 成员资格由章程、职务或加入程序决定，不行使公共权力 |
| 4 | `political-entities/` | `political-entity` | 政治主体 | 可立法、征税、司法、外交或行政强制 |
| 5 | `civilizations/` | `civilization` | 文明 | 已进入国家阶段的最大社会文化单位 |
| 6 | `cultures/` | `culture` | 文化 | 弥散共享的实践、形态、传统或运动，无固定组织边界 |
| 7 | `places/` | `place` | 地点 | 可回答「在……之内」的地理实体 |
| 8 | `buildings/` | `building` | 建筑 | 被建造、不可移动、可进入 |
| 9 | `works/` | `work` | 作品 | 被制作、可移动、可观看或触摸 |
| 10 | `publications/` | `publication` | 出版物 | 经刊行、具书目身份 |
| 11 | `archives/` | `archive` | 档案 | 未刊、以文献形态存在 |
| 12 | `terms/` | `term` | 术语 | 可下定义，指向一个具体词 |
| 13 | `concepts/` | `concept` | 观念 | 需一个以上术语才能说清的思想整体 |
| 14 | `events/` | `event` | 事件 | 一次性、有起止时间与参与者 |
| 15 | `procedures/` | `procedure` | 工序 | 可重复、有角色与步骤 |

> 判定顺序：①术语 → ②观念 → ③工序 → ④事件 → ⑤集体（家族/机构/政治主体/文明/文化）→ ⑥地点 → ⑦建筑 → ⑧作品 → ⑨文本（已刊出版物/未刊档案）→ ⑩人物。
> `term` 与 `concept` 的边界：单个可定义词归 `term`；需多个术语支撑的思想整体归 `concept`。
> 能由 `sub_type` 表达的差异不得晋升为新 `type`。

## 三、Structure Nodes（4 类）

| 目录 | node_type | 角色 | 判断规则 |
|------|-----------|------|---------|
| `structure/domains/` | `domain` | Level 1 总问题域 | 当前项目信息可视化史与理论 |
| `structure/dimensions/` | `dimension` | Level 2 分析维度 | 当前 A–E 五维度 |
| `structure/themes/` | `theme` | 稳定问题群 | hierarchy Level 3；A.1/B.2 等代码 |
| `structure/topics/` | `topic` | 可研究问题 | hierarchy Level 4；组织多类 KU 材料 |

> structure node 不是 knowledge unit。如果一个对象可包含多个 unit，应提升为 structure node。
> canonical hierarchy 为 domain -> dimension -> theme -> topic -> KU。Cluster 仅存在于 discovery candidate/work package，可对任意层级形成召回信号，但不能作为正式 structure node。

## 四、Assertion & Evidence 层

| 元素 | 存储 | 格式 |
|------|------|------|
| `claim` | `quality/claim-registry.yml` | YAML |
| `evidence` | `quality/` | JSON |
| `source` | 嵌入 claim/evidence | 内联 |
| `citation` | 嵌入 source | Chicago 17th |

> claim 不作为 knowledge unit 目录存在。旧 ideas/ 目录已归档至 claim-registry.yml。

## 五、废弃类型映射

| 旧 type | 新 type | 迁移日期 |
|---------|---------|---------|
| `concept` | `term` | 2026-05-08 |
| `technique` | `procedure` 或 `term` | 2026-05-08 |
| `case` | `event` 或 `topic`（structure node） | 2026-05-08 |
| `idea` | `claim-registry.yml` 或 `term` | 2026-05-08 |
| `theme` | structure node（非 knowledge unit） | 2026-05-08 |
| `conflict` | frontmatter `conflicts` 字段或 quality/ | 2026-05-08 |

完整映射见 `06-runtime/governance/taxonomy-migration-map.json`。
