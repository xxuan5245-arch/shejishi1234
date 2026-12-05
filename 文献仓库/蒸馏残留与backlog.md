# 蒸馏残留与 backlog（2026-12-03）

> 对照：`蒸馏队列.csv` 共 3,291 条候选；已落盘 2,508 个 KU；剩余 783 条。
> 说明：剩余条目不是都能建 KU。当前 `04-knowledge/units/` 只接受 8 类；family、political-entity、civilization、culture、concept、archive 没有独立存储目录，必须分流。

---

## 一、总账

| 项目 | 数量 |
|---|---:|
| 候选总数 | 3,291 |
| 已建 KU | 2,508 |
| 剩余 | 783 |
| 其中 `pending` | 35 |
| 其中 `admit` | 748 |

---

## 二、剩余分流

| 分流 | 数量 | 类型 | 处理 |
|---|---:|---|---|
| 8 类残留（重复/跳过/pending） | 251 | 8 类 | 已有同名卡或 pending，不再建卡 |
| term / claim 待判定 | 270 | culture 34、concept 236 | 具名文化/理论转 term；解释性断言转 claim |
| structure backlog | 218 | family 41、political-entity 143、civilization 34 | 等 structure 层或治理决定；不塞进 KU |
| archive backlog | 44 | archive 44 | 无 archive 目录；已刊转 publication，未刊留 backlog |
| **合计** | **783** | — | — |

---

## 三、剩余按 15 类

| 类型 | 剩余 |
|---|---:|
| `archive` 档案 | 44 |
| `building` 建筑 | 24 |
| `civilization` 文明 | 34 |
| `concept` 观念 | 236 |
| `culture` 文化 | 34 |
| `event` 事件 | 12 |
| `family` 家族 | 41 |
| `institution` 机构 | 13 |
| `person` 人物 | 13 |
| `place` 地点 | 77 |
| `political-entity` 政治主体 | 143 |
| `procedure` 工序 | 15 |
| `publication` 出版物 | 6 |
| `term` 术语 | 20 |
| `work` 作品 | 71 |

> 8 类残留（person/institution/place/work/publication/term/event/procedure/building）绝大多数是前批已判定“已有同名卡”或 `pending`，不是漏建。少数 building 可后续按 `place` 落盘。

---

## 四、为什么不继续硬建

1. `family`、`political-entity`、`civilization` 在 `04-knowledge/units/` 没有目录；硬建会触发未知类型目录检查。
2. `culture`、`concept` 需要逐条判 term 还是 claim；不能批量塞成 term，否则把断言写成定义。
3. `archive` 没有目录；未刊文献不能冒充 publication。
4. 35 条 `pending` 身份/范围未定，不能建卡。

---

## 五、下一步建议

1. 建 `political-entity` / `civilization` / `family` structure 节点或明确其不建卡。
2. 对 270 条 culture/concept 做 term/claim 二分批：先处理具名理论，再处理解释性断言。
3. 对 44 条 archive 逐条判已刊/未刊；已刊并入 publication，未刊留 backlog。
4. 统一处理 35 条 pending，补书名、拼写、正式名称后再决定。
