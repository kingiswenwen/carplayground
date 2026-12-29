# 汽车小镇车型清单

**200 款存档模型中，当前可选 24 款。** 改版前已有 132 款下架，这次从仍可选的 68 款中再下架 44 款。每款只计一次，编号沿用原目录，因早期车型合并和退役而不连续。

| 处理 | 数量 | 依据 |
| --- | ---: | --- |
| [保留](#keep) | 24 | 外形比例和车型特征清楚，轮组、玻璃与座舱细节可信 |
| [本次下架](#removed) | 44 | 当前模型在近看时仍有明显的材质、几何或结构问题 |
| [此前已下架](#prior) | 132 | 沿用此前逐车审核结论，包括车系或版本不符、模型粗糙等 |

## 怎样复核

- **视觉判断**　本次逐一查看 68 款模型的前斜视和侧视渲染，结合原有实车对照记录，检查比例、轮廓、车灯与格栅、轮组、玻璃与座舱，以及曲面反光。表中链接指向对应模型的原始预览。灯光和材质会影响观感，入选代表当前游戏视角下的判断，无法保证实车尺寸或每项配置都精确复刻。
- **文件校验**　核对了 200 份展厅模型与 200 份玩法模型的 SHA-256，以及 630 张登记渲染图的文件哈希和源模型哈希。每款均有前斜、侧面和俯视，另有 6 款各含 5 张补充视图。哈希只确认文件和审核版本一致，面数和文件大小均未作为入选门槛。
- **记录与恢复**　[审核表](../content/vehicle-review.json)保留原有实车参考页与核对记录。[处理履历](../content/model-preparation.json)列出修复或更换轮组的情况。[展示规则](../content/showroom.mjs)控制可选车型。下架保留源文件和历史编号，后续替换模型需要重新核对。

<a id="keep"></a>

## 保留 24 款

| 编号 | 车型 | 入选理由 | 模型预览 |
| --- | --- | --- | --- |
| CAR01 | 兰博基尼 Revuelto | 低楔形车鼻、Y 形灯区、门后折角风道清楚，玻璃下能看见座椅，轮圈内有制动盘和卡钳 | [前斜](../public/media/rendered-cars/car01-front-left.webp) · [侧面](../public/media/rendered-cars/car01-side.webp) |
| CAR03 | 保时捷 911 GT3 RS | 圆灯、双风道、天鹅颈尾翼和翼子板开口分明，轮辐、刹车与轮胎各有层次 | [前斜](../public/media/rendered-cars/car03-front-left.webp) · [侧面](../public/media/rendered-cars/car03-side.webp) |
| CAR07 | 科尼赛克 Jesko Attack | 水滴形座舱内可辨座椅和方向盘，侧进气网、五辐轮圈与高置尾翼清晰 | [前斜](../public/media/rendered-cars/car07-front-left.webp) · [侧面](../public/media/rendered-cars/car07-side.webp) |
| CAR09 | 雪佛兰 Corvette C8 Stingray | 中置座舱、侧风道和前杠格栅分区准确，车窗下能辨认内饰和座椅 | [前斜](../public/media/rendered-cars/car09-front-left.webp) · [侧面](../public/media/rendered-cars/car09-side.webp) |
| CAR10 | 梅赛德斯-AMG GT Coupé | 长机盖与靠后的座舱衔接自然，侧鳃、网状格栅与车轮制动结构清楚 | [前斜](../public/media/rendered-cars/car10-front-left.webp) · [侧面](../public/media/rendered-cars/car10-side.webp) |
| CAR14 | 丰田 GR Supra | 双泡车顶、后轮拱和短尾的比例协调，细辐轮圈、灯组和侧窗下的驾驶舱可辨 | [前斜](../public/media/rendered-cars/car14-front-left.webp) · [侧面](../public/media/rendered-cars/car14-side.webp) |
| CAR21 | 保时捷 718 Cayman | 低车鼻、固定翼和侧进气口轮廓清楚，前灯有明显灯罩，轮辐后可见刹车盘 | [前斜](../public/media/rendered-cars/car21-front-left.webp) · [侧面](../public/media/rendered-cars/car21-side.webp) |
| CAR24 | 路特斯 Emira | 黑顶、纵向灯组与侧进气口轮廓明确，透过车窗可见方向盘和座椅，轮内细节完整 | [前斜](../public/media/rendered-cars/car24-front-left.webp) · [侧面](../public/media/rendered-cars/car24-side.webp) |
| CAR48 | 迈凯伦 Senna | 双层车鼻、高位后翼与侧风道都有纵深，前灯、座舱和红色卡钳清晰 | [前斜](../public/media/rendered-cars/car48-front-left.webp) · [侧面](../public/media/rendered-cars/car48-side.webp) |
| CAR66 | 阿斯顿·马丁 DB11 | 长机盖、悬浮车顶和前轮后饰条连贯，窗下可见内饰，横向格栅分层明确 | [前斜](../public/media/rendered-cars/car66-front-left.webp) · [侧面](../public/media/rendered-cars/car66-side.webp) |
| CAR100 | 本田 S800 | 圆灯、镀铬保险杠与轮盖清楚，敞篷座舱的座椅纹理、细雨刮和方向盘可辨 | [前斜](../public/media/rendered-cars/car100-front-left.webp) · [侧面](../public/media/rendered-cars/car100-side.webp) |
| CAR105 | 宝马 M4 CSL | 纵向双肾、机盖双纹和短鸭尾清楚，轮辐、卡钳与座舱都有独立细节 | [前斜](../public/media/rendered-cars/car105-front-left.webp) · [侧面](../public/media/rendered-cars/car105-side.webp) |
| CAR143 | 迈凯伦 P1 | 弧形侧风道与低车鼻顺滑衔接，前灯、玻璃顶和轮圈中的卡钳可辨 | [前斜](../public/media/rendered-cars/car143-front-left.webp) · [侧面](../public/media/rendered-cars/car143-side.webp) |
| CAR163 | 大众 Golf GTI (Mk8) | 五门短尾、细红线和蜂窝下格栅清楚，侧窗内可见座椅，轮圈有鲜明的旋转造型 | [前斜](../public/media/rendered-cars/car163-front-left.webp) · [侧面](../public/media/rendered-cars/car163-side.webp) |
| CAR178 | 福特 Bronco | 方正车身、黑硬顶与外挂备胎比例协调，横格栅、圆灯和窗内座椅清晰 | [前斜](../public/media/rendered-cars/car178-front-left.webp) · [侧面](../public/media/rendered-cars/car178-side.webp) |
| CAR181 | 菲亚特 500 Abarth | 短车身、双圆灯、车身条纹和红色轮心相互呼应，玻璃有反射也能看见座椅 | [前斜](../public/media/rendered-cars/car181-front-left.webp) · [侧面](../public/media/rendered-cars/car181-side.webp) |
| CAR201 | 奥迪 A6 | 六边形中网、灯组、车窗镀铬条和浅色座椅细节完整，替换的细密多辐轮组与车身比例协调 | [前斜](../public/media/rendered-cars/car201-front-left.webp) · [侧面](../public/media/rendered-cars/car201-side.webp) |
| CAR205 | 雪佛兰 Silverado EV | 货厢斜撑与双排座舱的连接清楚，分体前灯、黑色踏板与双色轮圈层次分明 | [前斜](../public/media/rendered-cars/car205-front-left.webp) · [侧面](../public/media/rendered-cars/car205-side.webp) |
| CAR212 | 梅赛德斯·奔驰 G 63 | 外露门铰链、踏板、侧排气和尾部备胎齐备，座舱、轮胎纹理和卡钳可辨 | [前斜](../public/media/rendered-cars/car212-front-left.webp) · [侧面](../public/media/rendered-cars/car212-side.webp) |
| CAR213 | 日产 奇骏 | V 形中网、分层灯组和悬浮车顶易辨，车窗内的座椅、车顶架和双色轮圈清晰 | [前斜](../public/media/rendered-cars/car213-front-left.webp) · [侧面](../public/media/rendered-cars/car213-side.webp) |
| CAR228 | 现代 伊兰特 | 折线车侧搭配小尾翼和红色下沿，前格栅有多层结构，细辐轮圈与座舱易辨 | [前斜](../public/media/rendered-cars/car228-front-left.webp) · [侧面](../public/media/rendered-cars/car228-side.webp) |
| CAR237 | 宝马 5 系（E39） | 长机盖、四圆灯与后侧窗拐角清楚，窗内浅色座椅和轮辐内的卡钳可辨 | [前斜](../public/media/rendered-cars/car237-front-left.webp) · [侧面](../public/media/rendered-cars/car237-side.webp) |
| CAR256 | 梅赛德斯·奔驰 SL | 敞篷座舱、直瀑格栅与细长前灯分层清楚，多辐轮圈内的制动结构完整 | [前斜](../public/media/rendered-cars/car256-front-left.webp) · [侧面](../public/media/rendered-cars/car256-side.webp) |
| CAR340 | 庞蒂亚克 Bonneville | 车尾鳍、双色长车身和侧饰带轮廓连贯，双圆灯、白边轮胎与座椅内饰清楚 | [前斜](../public/media/rendered-cars/car340-front-left.webp) · [侧面](../public/media/rendered-cars/car340-side.webp) |

<a id="removed"></a>

## 本次下架 44 款

| 编号 | 车型 | 本次下架理由 | 模型预览 |
| --- | --- | --- | --- |
| CAR05 | 布加迪 Chiron Profilée | 轮圈内大面积纯黑，制动结构难以辨认，前唇反光破碎 | [前斜](../public/media/rendered-cars/car05-front-left.webp) · [侧面](../public/media/rendered-cars/car05-side.webp) |
| CAR15 | 丰田 GR86 | 门把手周围和后轮拱上方的反光呈波折状，车侧看起来凹凸不平 | [前斜](../public/media/rendered-cars/car15-front-left.webp) · [侧面](../public/media/rendered-cars/car15-side.webp) |
| CAR22 | 迈凯伦 Artura | 前风挡近乎隐形，前轮圈内的制动结构模糊，门后进气口周围反光杂乱 | [前斜](../public/media/rendered-cars/car22-front-left.webp) · [侧面](../public/media/rendered-cars/car22-side.webp) |
| CAR23 | 玛莎拉蒂 MC20 | 风挡与侧窗呈深色整片，座舱细节和前格栅纹理难以看清 | [前斜](../public/media/rendered-cars/car23-front-left.webp) · [侧面](../public/media/rendered-cars/car23-side.webp) |
| CAR26 | 捷豹 F-Type | 侧窗遮住座舱，前格栅近乎纯黑，轮圈采用通用替换件 | [前斜](../public/media/rendered-cars/car26-front-left.webp) · [侧面](../public/media/rendered-cars/car26-side.webp) |
| CAR32 | 兰博基尼 Aventador SVJ | 车鼻与机盖的高光断裂，风挡和侧窗的强反光遮住驾驶舱 | [前斜](../public/media/rendered-cars/car32-front-left.webp) · [侧面](../public/media/rendered-cars/car32-side.webp) |
| CAR39 | 兰博基尼 Centenario LP 770-4 | 前灯罩像平面色块，机盖中部反光呈锐利折线，轮内结构过于简略 | [前斜](../public/media/rendered-cars/car39-front-left.webp) · [侧面](../public/media/rendered-cars/car39-side.webp) |
| CAR43 | 法拉利 F40 | 轮圈反光连成银片，侧风道缺乏纵深，灯罩内细节模糊 | [前斜](../public/media/rendered-cars/car43-front-left.webp) · [侧面](../public/media/rendered-cars/car43-side.webp) |
| CAR65 | 科尼赛克 CCX | 侧风道与门板过渡生硬，前唇棱角明显，替换轮圈与其他车型雷同 | [前斜](../public/media/rendered-cars/car65-front-left.webp) · [侧面](../public/media/rendered-cars/car65-side.webp) |
| CAR85 | 丰田 MR2 (W20) | 前杠开口边缘呈锯齿状，跳灯缝很浅，替换轮圈缺少车型特点 | [前斜](../public/media/rendered-cars/car85-front-left.webp) · [侧面](../public/media/rendered-cars/car85-side.webp) |
| CAR89 | 丰田 Corolla Levin (AE92) | 车灯与轮圈发灰，制动结构被遮住，机盖反光呈块状 | [前斜](../public/media/rendered-cars/car89-front-left.webp) · [侧面](../public/media/rendered-cars/car89-side.webp) |
| CAR98 | 本田 Integra Type R (DB8) | 整片深色车窗遮住内饰，前轮拱棱角突出，轮圈与 MR2 等车重复 | [前斜](../public/media/rendered-cars/car98-front-left.webp) · [侧面](../public/media/rendered-cars/car98-side.webp) |
| CAR99 | 本田 NSX (1990) | 车鼻灯带、侧进气口细节较少，轮圈与 CCX 等车重复 | [前斜](../public/media/rendered-cars/car99-front-left.webp) · [侧面](../public/media/rendered-cars/car99-side.webp) |
| CAR108 | 宝马 M6 Gran Coupé | 轮胎很薄，轮圈反光过亮，前灯腔近乎全黑 | [前斜](../public/media/rendered-cars/car108-front-left.webp) · [侧面](../public/media/rendered-cars/car108-side.webp) |
| CAR113 | 梅赛德斯-奔驰 300 SL | 前灯和侧鳃缺少层次，车门下缘与侧裙出现明显杂点 | [前斜](../public/media/rendered-cars/car113-front-left.webp) · [侧面](../public/media/rendered-cars/car113-side.webp) |
| CAR118 | 奥迪 RS5 | 侧窗近乎不透明，前翼子板和后轮拱上方的高光有明显折痕 | [前斜](../public/media/rendered-cars/car118-front-left.webp) · [侧面](../public/media/rendered-cars/car118-side.webp) |
| CAR125 | 福特 Mustang Shelby GT500 | 前灯灯腔和上格栅近似平面色块，侧窗很难看清座舱 | [前斜](../public/media/rendered-cars/car125-front-left.webp) · [侧面](../public/media/rendered-cars/car125-side.webp) |
| CAR135 | 庞蒂亚克 Firebird Trans Am | 侧窗近乎整片灰黑，前后轮眉附近反射扭曲，头灯内结构模糊 | [前斜](../public/media/rendered-cars/car135-front-left.webp) · [侧面](../public/media/rendered-cars/car135-side.webp) |
| CAR140 | 法拉利 288 GTO | 前灯与前格栅过于扁平，替换的五辐轮圈与 MR2 等车重复 | [前斜](../public/media/rendered-cars/car140-front-left.webp) · [侧面](../public/media/rendered-cars/car140-side.webp) |
| CAR141 | 法拉利 Roma | 风挡和侧窗缺少玻璃反射，正侧视角能直接看穿座舱 | [前斜](../public/media/rendered-cars/car141-front-left.webp) · [侧面](../public/media/rendered-cars/car141-side.webp) |
| CAR144 | 迈凯伦 570S Spider | 侧窗和前风挡近乎隐形，门侧导流片呈整块黑色，前唇棱角突出 | [前斜](../public/media/rendered-cars/car144-front-left.webp) · [侧面](../public/media/rendered-cars/car144-side.webp) |
| CAR152 | 三菱 Lancer Evolution VI | 前格栅与保险杠进气口深度不足，轮圈高光过亮，制动盘不易辨认 | [前斜](../public/media/rendered-cars/car152-front-left.webp) · [侧面](../public/media/rendered-cars/car152-side.webp) |
| CAR158 | 劳斯莱斯 Phantom | 车窗镀铬框过亮，轮圈近似实心圆盘，后柱反光呈折线状 | [前斜](../public/media/rendered-cars/car158-front-left.webp) · [侧面](../public/media/rendered-cars/car158-side.webp) |
| CAR171 | 特斯拉 Model 3 | 两扇车门接缝附近和前翼子板的反光断裂，侧面有明显凹陷感 | [前斜](../public/media/rendered-cars/car171-front-left.webp) · [侧面](../public/media/rendered-cars/car171-side.webp) |
| CAR173 | 别克 Skylark Convertible (1953) | 圆灯内结构不清晰，前格栅、保险杠和轮圈的高光连成一片 | [前斜](../public/media/rendered-cars/car173-front-left.webp) · [侧面](../public/media/rendered-cars/car173-side.webp) |
| CAR177 | 雷克萨斯 ES Hybrid | 轮眉、机盖和车侧折面明显，纺锤形格栅近乎纯黑，轮圈发白 | [前斜](../public/media/rendered-cars/car177-front-left.webp) · [侧面](../public/media/rendered-cars/car177-side.webp) |
| CAR203 | 奥迪 RS Q8 | 前轮眉、侧裙和车门接缝处的反光断开，侧窗和风挡发灰 | [前斜](../public/media/rendered-cars/car203-front-left.webp) · [侧面](../public/media/rendered-cars/car203-side.webp) |
| CAR209 | 吉普 大切诺基 | 前后车窗近乎全黑，头灯内部近似平面线稿，轮胎偏蓝 | [前斜](../public/media/rendered-cars/car209-front-left.webp) · [侧面](../public/media/rendered-cars/car209-side.webp) |
| CAR216 | 丰田 普锐斯 | 轮拱和前杠块面明显，头灯模糊，通用轮圈搭配醒目的黄色卡钳 | [前斜](../public/media/rendered-cars/car216-front-left.webp) · [侧面](../public/media/rendered-cars/car216-side.webp) |
| CAR217 | 丰田 GR Yaris | 前灯和进气口过于扁平，轮圈、卡钳与普锐斯等车重复 | [前斜](../public/media/rendered-cars/car217-front-left.webp) · [侧面](../public/media/rendered-cars/car217-side.webp) |
| CAR219 | 沃尔沃 V60 | 车窗遮住座舱，门缝和灯腔细节不足，替换轮圈缺少车型特点 | [前斜](../public/media/rendered-cars/car219-front-left.webp) · [侧面](../public/media/rendered-cars/car219-side.webp) |
| CAR221 | 梅赛德斯·奔驰 E 级 | 车门接缝不清晰，前格栅深度不足，五辐轮圈内的制动细节模糊 | [前斜](../public/media/rendered-cars/car221-front-left.webp) · [侧面](../public/media/rendered-cars/car221-side.webp) |
| CAR224 | 宝马 7 系 | 前灯与深色车漆几乎融为一体，轮圈像白色扇片，轮毂中心缺少细节 | [前斜](../public/media/rendered-cars/car224-front-left.webp) · [侧面](../public/media/rendered-cars/car224-side.webp) |
| CAR233 | 菲亚特 Toro | 前翼子板和货厢侧面高光破碎，替换轮圈与卡钳缺乏皮卡辨识度 | [前斜](../public/media/rendered-cars/car233-front-left.webp) · [侧面](../public/media/rendered-cars/car233-side.webp) |
| CAR234 | 奥迪 A4 Avant | 灯罩纹理模糊，前风挡偏褐，车门把手与油箱盖附近反光扭曲 | [前斜](../public/media/rendered-cars/car234-front-left.webp) · [侧面](../public/media/rendered-cars/car234-side.webp) |
| CAR238 | 宝马 X1 | 前轮眉和车身侧面多边形明显，双肾格栅缺少纵深 | [前斜](../public/media/rendered-cars/car238-front-left.webp) · [侧面](../public/media/rendered-cars/car238-side.webp) |
| CAR239 | 雪佛兰 S10 | 矩形头灯区近乎全黑，格栅和前杠细节较少，车窗反光有条纹 | [前斜](../public/media/rendered-cars/car239-front-left.webp) · [侧面](../public/media/rendered-cars/car239-side.webp) |
| CAR240 | 雪佛兰 科鲁兹 | 车门、油箱盖和轮拱附近反光起伏明显，轮圈与制动结构混成暗色 | [前斜](../public/media/rendered-cars/car240-front-left.webp) · [侧面](../public/media/rendered-cars/car240-side.webp) |
| CAR247 | 菲亚特 Bravo | 轮拱折面明显，灯腔发灰，轮圈反光发白，轮内结构难辨 | [前斜](../public/media/rendered-cars/car247-front-left.webp) · [侧面](../public/media/rendered-cars/car247-side.webp) |
| CAR254 | 梅赛德斯·奔驰 170 S | 车门和后翼子板的高光扭曲成角，挡风玻璃发白，轮毂细节不清晰 | [前斜](../public/media/rendered-cars/car254-front-left.webp) · [侧面](../public/media/rendered-cars/car254-side.webp) |
| CAR255 | 梅赛德斯·奔驰 S 级 | 侧窗下缘出现黑色方块，车门与后翼子板的反光破碎 | [前斜](../public/media/rendered-cars/car255-front-left.webp) · [侧面](../public/media/rendered-cars/car255-side.webp) |
| CAR261 | 标致 206 | 玻璃偏绿且反光杂乱，轮圈过亮，前杠雾灯位置像黑色圆孔 | [前斜](../public/media/rendered-cars/car261-front-left.webp) · [侧面](../public/media/rendered-cars/car261-side.webp) |
| CAR269 | 大众 up! | 车顶和轮眉棱角明显，前灯细节简略，替换轮圈与普锐斯等车雷同 | [前斜](../public/media/rendered-cars/car269-front-left.webp) · [侧面](../public/media/rendered-cars/car269-side.webp) |
| CAR274 | 雷诺 Clio | 后侧窗下方和机盖反光呈连续锯齿，前灯过亮，灯腔层次不足 | [前斜](../public/media/rendered-cars/car274-front-left.webp) · [侧面](../public/media/rendered-cars/car274-side.webp) |

<a id="prior"></a>

## 此前已下架 132 款

| 编号 | 车型 | 原审核记录 | 模型预览 |
| --- | --- | --- | --- |
| CAR06 | 帕加尼 Huayra | 固定大尾翼和分流器更接近BC等特殊版本，车库只标Huayra，版本未核准 | [前斜](../public/media/rendered-cars/car06-front-left.webp) · [侧面](../public/media/rendered-cars/car06-side.webp) |
| CAR08 | 阿斯顿·马丁 Vantage | 与普通Roadster相比多出高尾翼和改装包围，车型卡片未说明版本 | [前斜](../public/media/rendered-cars/car08-front-left.webp) · [侧面](../public/media/rendered-cars/car08-side.webp) |
| CAR11 | 奥迪 R8 Coupé | 前轮处于转向状态，宽体轮眉、机盖双开孔与外伸前铲和原厂R8不同 | [前斜](../public/media/rendered-cars/car11-front-left.webp) · [侧面](../public/media/rendered-cars/car11-side.webp) |
| CAR29 | 道奇 Viper | 大尾翼和前铲指向ACR套件，机盖通风口及前翼子板细节未能确认 | [前斜](../public/media/rendered-cars/car29-front-left.webp) · [侧面](../public/media/rendered-cars/car29-side.webp) |
| CAR30 | 宝马 i8 | 双肾和悬浮顶可辨，但灯体近乎消失，车窗与轮毂缺少实车层次 | [前斜](../public/media/rendered-cars/car30-front-left.webp) · [侧面](../public/media/rendered-cars/car30-side.webp) |
| CAR31 | 兰博基尼 Countach | 整片不透明黑窗、轮拱和车头块面过度简化 | [前斜](../public/media/rendered-cars/car31-front-left.webp) · [侧面](../public/media/rendered-cars/car31-side.webp) |
| CAR45 | 法拉利 599 GTO | 加了高支架尾翼和下包围，实拍599 GTO为无高翼的原厂车尾 | [前斜](../public/media/rendered-cars/car45-front-left.webp) · [侧面](../public/media/rendered-cars/car45-side.webp) |
| CAR56 | 保时捷 918 Spyder | 高位排气可见，但车尾网面与车漆混色，缺少实拍中的黑色横向尾面与灯罩层次 | [前斜](../public/media/rendered-cars/car56-front-left.webp) · [侧面](../public/media/rendered-cars/car56-side.webp) |
| CAR60 | 布加迪 Veyron | 车头和翼子板多边形明显，轮毂、窗线和前格栅还原不足 | [前斜](../public/media/rendered-cars/car60-front-left.webp) · [侧面](../public/media/rendered-cars/car60-side.webp) |
| CAR62 | 帕加尼 Utopia | 后扩散器和排气区过于平整，灯腔、散热口层次不足 | [前斜](../public/media/rendered-cars/car62-front-left.webp) · [侧面](../public/media/rendered-cars/car62-side.webp) |
| CAR111 | 宝马 M3 (E30) | 前轮固定在明显转向的姿态，尾灯接近白色，后翼子板和车门出现不自然折面 | [前斜](../public/media/rendered-cars/car111-front-left.webp) · [侧面](../public/media/rendered-cars/car111-side.webp) |
| CAR119 | 雪佛兰 Camaro | 源标题标1970款，但模型前灯藏在横向格栅内，车顶与后侧窗也不同 | [前斜](../public/media/rendered-cars/car119-front-left.webp) · [侧面](../public/media/rendered-cars/car119-side.webp) |
| CAR120 | 道奇 Challenger SRT | 车窗全黑、前灯近乎不可见，车侧缺少车门与把手细节 | [前斜](../public/media/rendered-cars/car120-front-left.webp) · [侧面](../public/media/rendered-cars/car120-side.webp) |
| CAR147 | 阿斯顿·马丁 Valour | 头灯、机盖隆起与前进气口的细节不及实拍，尾窗百叶近似平面刻线 | [前斜](../public/media/rendered-cars/car147-front-left.webp) · [侧面](../public/media/rendered-cars/car147-side.webp) |
| CAR149 | 保时捷 Taycan Turbo S | 车头轮廓接近，轮组与车身接合、玻璃层次不足。来源标题含另一款游戏名，出处待核 | [前斜](../public/media/rendered-cars/car149-front-left.webp) · [侧面](../public/media/rendered-cars/car149-side.webp) |
| CAR160 | 比亚迪 Seal | 轮廓能认出海豹，但后轮上方和尾灯内侧出现不自然凹折，灯罩细节不足 | [前斜](../public/media/rendered-cars/car160-front-left.webp) · [侧面](../public/media/rendered-cars/car160-side.webp) |
| CAR161 | 本田 Civic Type R (EK9) | 三门车身相符，但尾灯缺少红色分区，灯具和轮拱造型过度简化 | [前斜](../public/media/rendered-cars/car161-front-left.webp) · [侧面](../public/media/rendered-cars/car161-side.webp) |
| CAR165 | 铃木 Swift | 前翼子板、油箱盖及后轮拱出现成片三角凹陷，轮组缺少细节 | [前斜](../public/media/rendered-cars/car165-front-left.webp) · [侧面](../public/media/rendered-cars/car165-side.webp) |
| CAR168 | 斯巴鲁 Impreza WRX STI (2004) | 侧门明显块状凹凸、车窗纯色封死，机盖和前唇为改装式 | [前斜](../public/media/rendered-cars/car168-front-left.webp) · [侧面](../public/media/rendered-cars/car168-side.webp) |
| CAR169 | 丰田 Crown Athlete (S210) | 车身明显降低，轮胎上缘被轮眉遮住，白色轮圈及低姿态与实拍不同 | [前斜](../public/media/rendered-cars/car169-front-left.webp) · [侧面](../public/media/rendered-cars/car169-side.webp) |
| CAR172 | 凯迪拉克 Escalade | 门板和前翼子板明显凹折，窗柱和轮毂材质不自然 | [前斜](../public/media/rendered-cars/car172-front-left.webp) · [侧面](../public/media/rendered-cars/car172-side.webp) |
| CAR174 | 路虎 Range Rover (2006) | 车头和尾灯缺少分色，翼子板及侧面门板有不自然的棱角 | [前斜](../public/media/rendered-cars/car174-front-left.webp) · [侧面](../public/media/rendered-cars/car174-side.webp) |
| CAR182 | 宝马 X5 M Competition | 车窗和进气网接近同一灰色，侧面及车尾有明显硬折面 | [前斜](../public/media/rendered-cars/car182-front-left.webp) · [侧面](../public/media/rendered-cars/car182-side.webp) |
| CAR185 | 菲亚特 850 Spider | 风挡和侧窗呈实心灰板，红色车身后舱和乘员舱细节不足 | [前斜](../public/media/rendered-cars/car185-front-left.webp) · [侧面](../public/media/rendered-cars/car185-side.webp) |
| CAR192 | 比亚迪 Dolphin | 前灯像一片白板，车顶与风挡交界呈突兀的黑色三角，后轮拱反光畸变 | [前斜](../public/media/rendered-cars/car192-front-left.webp) · [侧面](../public/media/rendered-cars/car192-side.webp) |
| CAR194 | 梅赛德斯·奔驰 190 E | 大尾翼和宽包围是赛车化外观，前后灯缺少分色，不能代表普通190 E | [前斜](../public/media/rendered-cars/car194-front-left.webp) · [侧面](../public/media/rendered-cars/car194-side.webp) |
| CAR202 | 奥迪 Q7 | 灰色玻璃和灯组缺乏层次，尾灯偏暗，车身折角生硬 | [前斜](../public/media/rendered-cars/car202-front-left.webp) · [侧面](../public/media/rendered-cars/car202-side.webp) |
| CAR206 | 本田 CR-V | 虽有CR-V的格栅和尾灯轮廓，但车窗全黑、门板缺少层次，侧面过于简化 | [前斜](../public/media/rendered-cars/car206-front-left.webp) · [侧面](../public/media/rendered-cars/car206-side.webp) |
| CAR208 | 现代 途胜 | 格栅形状接近，但实车灯腔、轮眉及后围细节还原不足 | [前斜](../public/media/rendered-cars/car208-front-left.webp) · [侧面](../public/media/rendered-cars/car208-side.webp) |
| CAR210 | 起亚 狮铂拓界 | 前灯分区和D柱明显扭折，轮拱面片感重，侧窗缺乏层次 | [前斜](../public/media/rendered-cars/car210-front-left.webp) · [侧面](../public/media/rendered-cars/car210-side.webp) |
| CAR214 | 斯巴鲁 森林人 | 机盖进气口、行李架配置与所选实拍不同，尾灯和后杠分件过度简化 | [前斜](../public/media/rendered-cars/car214-front-left.webp) · [侧面](../public/media/rendered-cars/car214-side.webp) |
| CAR215 | 铃木 Carry | 单排货箱比例相近，前灯、框架及翼子板过于方直，具体年款未核准 | [前斜](../public/media/rendered-cars/car215-front-left.webp) · [侧面](../public/media/rendered-cars/car215-side.webp) |
| CAR218 | 大众 Tiguan | 前格栅和行李架可以识别，但窗面黑成一片，后翼子板和车门反光不连贯 | [前斜](../public/media/rendered-cars/car218-front-left.webp) · [侧面](../public/media/rendered-cars/car218-side.webp) |
| CAR220 | 大众 Transporter T1 | 分体前窗可辨，但侧面出现折面反光、灯具简单、门板细节不连贯 | [前斜](../public/media/rendered-cars/car220-front-left.webp) · [侧面](../public/media/rendered-cars/car220-side.webp) |
| CAR222 | 丰田 凯美瑞 | 前格栅和后灯与车漆近乎同色，前脸缺少实车的镀铬及灯体层次 | [前斜](../public/media/rendered-cars/car222-front-left.webp) · [侧面](../public/media/rendered-cars/car222-side.webp) |
| CAR223 | 宝马 X3 | 车窗接近实心，轮毂大面积泛白，车尾牌照区与后杠过于平面 | [前斜](../public/media/rendered-cars/car223-front-left.webp) · [侧面](../public/media/rendered-cars/car223-side.webp) |
| CAR225 | 菲亚特 Ducato | 短轴外形可辨，后门、铰链和尾灯缺少必要结构，车身大块纯色 | [前斜](../public/media/rendered-cars/car225-front-left.webp) · [侧面](../public/media/rendered-cars/car225-side.webp) |
| CAR230 | 起亚 Soul | 车顶、立柱、窗框过于方直，前灯和中网分区与2023款不符 | [前斜](../public/media/rendered-cars/car230-front-left.webp) · [侧面](../public/media/rendered-cars/car230-side.webp) |
| CAR231 | 雪佛兰 Express | 后部车顶出现黑色包边，后门缝和灯具分色明显缺失 | [前斜](../public/media/rendered-cars/car231-front-left.webp) · [侧面](../public/media/rendered-cars/car231-side.webp) |
| CAR232 | 雪佛兰 Blazer | 车身轮廓接近，轮圈泛白、翼子板和门缝附近有不自然的硬折面 | [前斜](../public/media/rendered-cars/car232-front-left.webp) · [侧面](../public/media/rendered-cars/car232-side.webp) |
| CAR235 | 奥迪 A8 | 车窗与车身同色，前灯灯罩和车窗立柱细节难分辨 | [前斜](../public/media/rendered-cars/car235-front-left.webp) · [侧面](../public/media/rendered-cars/car235-side.webp) |
| CAR236 | 奥迪 Q3 Sportback | 斜背与格栅可辨，但前后门板反光呈三角折面，轮拱周围有不自然凹陷 | [前斜](../public/media/rendered-cars/car236-front-left.webp) · [侧面](../public/media/rendered-cars/car236-side.webp) |
| CAR241 | 雪佛兰 Impala（1967） | 侧面有两只门把手和后门缝，实际是四门车身，资料却标双门 | [前斜](../public/media/rendered-cars/car241-front-left.webp) · [侧面](../public/media/rendered-cars/car241-side.webp) |
| CAR242 | 克莱斯勒 PT Cruiser | 车头格栅与车漆混色、前灯发灰，窗框和轮拱的曲面不够连贯 | [前斜](../public/media/rendered-cars/car242-front-left.webp) · [侧面](../public/media/rendered-cars/car242-side.webp) |
| CAR244 | 道奇 Durango | 全黑灯面及玻璃，前杠风口和贯穿尾灯分区不完整 | [前斜](../public/media/rendered-cars/car244-front-left.webp) · [侧面](../public/media/rendered-cars/car244-side.webp) |
| CAR245 | 道奇 Ram 3500 | 后轮拱保留了外扩轮廓，但车头灯组、中网与轮圈层次不足 | [前斜](../public/media/rendered-cars/car245-front-left.webp) · [侧面](../public/media/rendered-cars/car245-side.webp) |
| CAR246 | 菲亚特 147 | 方灯和双门比例相近，门板、玻璃和前格栅均像平面贴片 | [前斜](../public/media/rendered-cars/car246-front-left.webp) · [侧面](../public/media/rendered-cars/car246-side.webp) |
| CAR248 | 菲亚特 Idea | 高顶比例接近，但灯具像平面贴图，前挡与侧窗框过厚，车轮与实拍差异大 | [前斜](../public/media/rendered-cars/car248-front-left.webp) · [侧面](../public/media/rendered-cars/car248-side.webp) |
| CAR250 | 福特 Escort XR3 | 车身折角明显，窗框和部分尾灯简化，车轮近似贴片 | [前斜](../public/media/rendered-cars/car250-front-left.webp) · [侧面](../public/media/rendered-cars/car250-side.webp) |
| CAR251 | 现代 Creta | 分体灯属于后续车款，车门玻璃几乎纯色、后侧围有明显折面 | [前斜](../public/media/rendered-cars/car251-front-left.webp) · [侧面](../public/media/rendered-cars/car251-side.webp) |
| CAR253 | 起亚 Picanto | 车顶后段、窗框及前翼子板有明显棱角与折面反光 | [前斜](../public/media/rendered-cars/car253-front-left.webp) · [侧面](../public/media/rendered-cars/car253-side.webp) |
| CAR257 | 梅赛德斯·奔驰 Sprinter | 侧窗直接贴在大块车身上，尾门与轮组细节过度简化 | [前斜](../public/media/rendered-cars/car257-front-left.webp) · [侧面](../public/media/rendered-cars/car257-side.webp) |
| CAR264 | 达契亚 Duster | 车顶行李架、车窗、门槛和前脸块面化，尾灯与车身混色 | [前斜](../public/media/rendered-cars/car264-front-left.webp) · [侧面](../public/media/rendered-cars/car264-side.webp) |
| CAR265 | 铃木 S-Cross | 风挡不透明、侧窗却像缺了玻璃，车轮与车身接合处粗糙 | [前斜](../public/media/rendered-cars/car265-front-left.webp) · [侧面](../public/media/rendered-cars/car265-side.webp) |
| CAR266 | 丰田 Hilux | 双排货箱比例接近，但尾灯和车尾与漆面一体、窗框缺少细节 | [前斜](../public/media/rendered-cars/car266-front-left.webp) · [侧面](../public/media/rendered-cars/car266-side.webp) |
| CAR267 | 沃尔沃 XC60 | 门板与后窗出现锯齿状反光，车头灯带与前杠结构不够清楚 | [前斜](../public/media/rendered-cars/car267-front-left.webp) · [侧面](../public/media/rendered-cars/car267-side.webp) |
| CAR270 | 丰田 Fortuner | 同代实车前灯较薄，模型前脸、窗框和车门有大面积三角折面 | [前斜](../public/media/rendered-cars/car270-front-left.webp) · [侧面](../public/media/rendered-cars/car270-side.webp) |
| CAR272 | 福特 Corcel II | 双门斜背基本相符，窗框、头灯及前格栅缺少实物层次 | [前斜](../public/media/rendered-cars/car272-front-left.webp) · [侧面](../public/media/rendered-cars/car272-side.webp) |
| CAR273 | 雪佛兰 Spin | 乘员舱高顶符合，但前脸有破碎色块、门板折面严重 | [前斜](../public/media/rendered-cars/car273-front-left.webp) · [侧面](../public/media/rendered-cars/car273-side.webp) |
| CAR275 | 标致 405 | 车窗大面积不透光，前后灯和格栅简化为色条 | [前斜](../public/media/rendered-cars/car275-front-left.webp) · [侧面](../public/media/rendered-cars/car275-side.webp) |
| CAR277 | 日产 Frontier | 前后保险杠和侧面棱角生硬，车窗和中网与车漆缺乏边界 | [前斜](../public/media/rendered-cars/car277-front-left.webp) · [侧面](../public/media/rendered-cars/car277-side.webp) |
| CAR278 | 本田 City | 黑色整片玻璃、轮圈和灯具近乎平面，车门把手缺少细节 | [前斜](../public/media/rendered-cars/car278-front-left.webp) · [侧面](../public/media/rendered-cars/car278-side.webp) |
| CAR279 | 五菱 宏光 MINIEV | 对照图为矩形灯和横向黑色饰板，模型用圆形灯芯与白色前围，车身、车轮过于玩具化 | [前斜](../public/media/rendered-cars/car279-front-left.webp) · [侧面](../public/media/rendered-cars/car279-side.webp) |
| CAR280 | 宝骏 悦也 | 每侧一扇车门，侧窗多出竖分隔，车身较方直，格栅灯组和尾门细节不足 | [前斜](../public/media/rendered-cars/car280-front-left.webp) · [侧面](../public/media/rendered-cars/car280-side.webp) |
| CAR281 | 比亚迪 海鸥 | 三角灯和黑饰带有模仿，但窗柱、肩线、前杠折面和轮圈过于粗糙 | [前斜](../public/media/rendered-cars/car281-front-left.webp) · [侧面](../public/media/rendered-cars/car281-side.webp) |
| CAR282 | 小米 SU7 | 车顶和腰线曲面失真，灯组变成平面条纹，车头与实车水滴大灯不符 | [前斜](../public/media/rendered-cars/car282-front-left.webp) · [侧面](../public/media/rendered-cars/car282-side.webp) |
| CAR283 | 理想 MEGA | 实车车顶到前风挡平滑过渡，模型车厢、窗角及尾部被切成硬折面 | [前斜](../public/media/rendered-cars/car283-front-left.webp) · [侧面](../public/media/rendered-cars/car283-side.webp) |
| CAR284 | 仰望 U8 | 前灯带与格栅的衔接及车头细节不足，备胎罩和D柱过于几何化 | [前斜](../public/media/rendered-cars/car284-front-left.webp) · [侧面](../public/media/rendered-cars/car284-side.webp) |
| CAR285 | 坦克 300 | 实车突出式轮拱及格栅横条不足，车门、翼子板和轮组明显积木化 | [前斜](../public/media/rendered-cars/car285-front-left.webp) · [侧面](../public/media/rendered-cars/car285-side.webp) |
| CAR286 | 欧拉 好猫 | 实车前灯嵌入圆润翼子板，模型灯体外凸、车头扁平、车尾切面过硬 | [前斜](../public/media/rendered-cars/car286-front-left.webp) · [侧面](../public/media/rendered-cars/car286-side.webp) |
| CAR287 | 红旗 H9 | 双色外观近似，但前格栅近似平板，后灯及镀铬分区缺失 | [前斜](../public/media/rendered-cars/car287-front-left.webp) · [侧面](../public/media/rendered-cars/car287-side.webp) |
| CAR288 | 蔚来 ET5 旅行版 | 车顶、后柱和灯组比例偏差明显，侧窗缺少真实弧面 | [前斜](../public/media/rendered-cars/car288-front-left.webp) · [侧面](../public/media/rendered-cars/car288-side.webp) |
| CAR289 | 小鹏 P7 | 贯穿前灯、下方分体大灯和车尾型面被简化为直线和色块 | [前斜](../public/media/rendered-cars/car289-front-left.webp) · [侧面](../public/media/rendered-cars/car289-side.webp) |
| CAR290 | 极氪 001 | 前轮拱与车头过平，缺失实车纵向分体灯与厚实前肩 | [前斜](../public/media/rendered-cars/car290-front-left.webp) · [侧面](../public/media/rendered-cars/car290-side.webp) |
| CAR291 | 名爵 Cyberster | 敞篷结构、座舱及尾部箭形灯细节不足，轮组模板化 | [前斜](../public/media/rendered-cars/car291-front-left.webp) · [侧面](../public/media/rendered-cars/car291-side.webp) |
| CAR292 | 斯玛特 fortwo | 黑色车顶像浮板，门框和后柱直角化，与实车弧形安全框不符 | [前斜](../public/media/rendered-cars/car292-front-left.webp) · [侧面](../public/media/rendered-cars/car292-side.webp) |
| CAR293 | 特斯拉 Cybertruck | 大致三角侧形保留，但车门、灯带、轮拱细节及不锈钢质感缺失 | [前斜](../public/media/rendered-cars/car293-front-left.webp) · [侧面](../public/media/rendered-cars/car293-side.webp) |
| CAR294 | 大众 ID. Buzz | 车头和侧窗过直，前后灯与标志区域变成细条和圆片 | [前斜](../public/media/rendered-cars/car294-front-left.webp) · [侧面](../public/media/rendered-cars/car294-side.webp) |
| CAR295 | 吉普 牧马人 | 轮拱、前桥、格栅和门铰被简化，车顶和挡风框像积木 | [前斜](../public/media/rendered-cars/car295-front-left.webp) · [侧面](../public/media/rendered-cars/car295-side.webp) |
| CAR296 | 福特 F-150 | 对照同为单排的F-150，前灯、机盖和轮拱被压成方块，货箱和轮毂缺少细节 | [前斜](../public/media/rendered-cars/car296-front-left.webp) · [侧面](../public/media/rendered-cars/car296-side.webp) |
| CAR297 | 丰田 兰德酷路泽 70 | D柱和车门角度偏差大，格栅、翼子板、后备胎细节不足 | [前斜](../public/media/rendered-cars/car297-front-left.webp) · [侧面](../public/media/rendered-cars/car297-side.webp) |
| CAR298 | 德罗宁 DMC-12 | 灯组、保险杠和车门框缺少结构，轮毂及材质平面化 | [前斜](../public/media/rendered-cars/car298-front-left.webp) · [侧面](../public/media/rendered-cars/car298-side.webp) |
| CAR299 | 马自达 3 | 对照同代两厢车尾，模型尾门和灯组被简化，牌照位置及后杠层次不符 | [前斜](../public/media/rendered-cars/car299-front-left.webp) · [侧面](../public/media/rendered-cars/car299-side.webp) |
| CAR300 | 大众 甲壳虫 | 经典拱顶及前后轮拱能辨认，但车窗、灯圈和门框轮廓生硬，保险杠过度简化 | [前斜](../public/media/rendered-cars/car300-front-left.webp) · [侧面](../public/media/rendered-cars/car300-side.webp) |
| CAR301 | 雪铁龙 2CV | 车门、机舱盖和车顶折面突出，前翼子板与实车曲面不符 | [前斜](../public/media/rendered-cars/car301-front-left.webp) · [侧面](../public/media/rendered-cars/car301-side.webp) |
| CAR302 | 宝马 i3 | 实车双肾和异形前灯被换成圆形小灯，侧窗下沿及尾部失真 | [前斜](../public/media/rendered-cars/car302-front-left.webp) · [侧面](../public/media/rendered-cars/car302-side.webp) |
| CAR303 | 劳斯莱斯 闪灵 | 格栅简化为平板，矩形尾灯和机盖分区不足，侧面曲线失真 | [前斜](../public/media/rendered-cars/car303-front-left.webp) · [侧面](../public/media/rendered-cars/car303-side.webp) |
| CAR304 | 丰田 埃尔法 | A柱、侧窗及中门分割僵硬，盾形格栅和前灯组合不符 | [前斜](../public/media/rendered-cars/car304-front-left.webp) · [侧面](../public/media/rendered-cars/car304-side.webp) |
| CAR305 | 奥迪 A3 | 头灯、格栅和轮圈材质平面，车侧门缝与玻璃边界粗糙 | [前斜](../public/media/rendered-cars/car305-front-left.webp) · [侧面](../public/media/rendered-cars/car305-side.webp) |
| CAR306 | 宝马 X7 | 车窗连成深色平面，车门分割弱，分体灯及格栅细节不足 | [前斜](../public/media/rendered-cars/car306-front-left.webp) · [侧面](../public/media/rendered-cars/car306-side.webp) |
| CAR307 | 奇瑞 瑞虎 8 PRO | 前灯、后窗和轮拱面片感重，缺少实车车身转折和轮毂层次 | [前斜](../public/media/rendered-cars/car307-front-left.webp) · [侧面](../public/media/rendered-cars/car307-side.webp) |
| CAR308 | 雪佛兰 迈锐宝 | 保险杠、格栅和车窗缺少结构，车身侧面没有完整门缝 | [前斜](../public/media/rendered-cars/car308-front-left.webp) · [侧面](../public/media/rendered-cars/car308-side.webp) |
| CAR309 | 雪佛兰 Caprice 旅行版 | 外观像八十年代方头旅行版，源标题却标1998，车顶行李还遮住部分车身 | [前斜](../public/media/rendered-cars/car309-front-left.webp) · [侧面](../public/media/rendered-cars/car309-side.webp) |
| CAR310 | 雪佛兰 Damas | 头灯像黑色凹槽，侧窗、车轮与车门分件过度简化 | [前斜](../public/media/rendered-cars/car310-front-left.webp) · [侧面](../public/media/rendered-cars/car310-side.webp) |
| CAR311 | 雪佛兰 Monza | 车窗实心，灯组和保险杠接近方块，侧面细节不足 | [前斜](../public/media/rendered-cars/car311-front-left.webp) · [侧面](../public/media/rendered-cars/car311-side.webp) |
| CAR312 | 雪佛兰 Onix Plus | 前格栅能对应，但车窗一片黑，轮拱和车门交接处有明显形变 | [前斜](../public/media/rendered-cars/car312-front-left.webp) · [侧面](../public/media/rendered-cars/car312-side.webp) |
| CAR313 | 雪铁龙 C3 Picasso | 车门出现不自然折面、玻璃和后灯框几何粗糙 | [前斜](../public/media/rendered-cars/car313-front-left.webp) · [侧面](../public/media/rendered-cars/car313-side.webp) |
| CAR314 | 雪铁龙 赛纳 Picasso | 蛋形座舱能识别，但车窗、前后灯和轮圈为低细节色块 | [前斜](../public/media/rendered-cars/car314-front-left.webp) · [侧面](../public/media/rendered-cars/car314-side.webp) |
| CAR315 | 道奇 酷威 | 车身表面起伏异常，灯组、中网泛白，车窗封闭 | [前斜](../public/media/rendered-cars/car315-front-left.webp) · [侧面](../public/media/rendered-cars/car315-side.webp) |
| CAR316 | 菲亚特 领雅 | 门板凹折明显，头灯和后保险杠没有独立材质层次 | [前斜](../public/media/rendered-cars/car316-front-left.webp) · [侧面](../public/media/rendered-cars/car316-side.webp) |
| CAR317 | 菲亚特 朋多 | 黑窗、方形尾灯和通用轮组没有对应实车灯腔与车门细节 | [前斜](../public/media/rendered-cars/car317-front-left.webp) · [侧面](../public/media/rendered-cars/car317-side.webp) |
| CAR318 | 菲亚特 Tipo | 对照新款三厢车，模型前灯和格栅近白色片，尾灯混入车漆 | [前斜](../public/media/rendered-cars/car318-front-left.webp) · [侧面](../public/media/rendered-cars/car318-side.webp) |
| CAR319 | 福特 嘉年华 | 立柱和玻璃分区简化，侧面反光不连贯，前后灯没有灯腔层次 | [前斜](../public/media/rendered-cars/car319-front-left.webp) · [侧面](../public/media/rendered-cars/car319-side.webp) |
| CAR320 | 福特 福克斯 | 对照初代三厢福克斯，前灯、尾灯和轮组过度简化，玻璃纯黑 | [前斜](../public/media/rendered-cars/car320-front-left.webp) · [侧面](../public/media/rendered-cars/car320-side.webp) |
| CAR321 | 福特 Landau | 车头灯体、前围和车身腰线简化成直条，窗框分割不足 | [前斜](../public/media/rendered-cars/car321-front-left.webp) · [侧面](../public/media/rendered-cars/car321-side.webp) |
| CAR322 | 福特 T 型车 | 已找到同为封闭式Fordor的实车，模型车门铰链、翼子板、散热器和轮辐细节仍过于简化 | [前斜](../public/media/rendered-cars/car322-front-left.webp) · [侧面](../public/media/rendered-cars/car322-side.webp) |
| CAR323 | 本田 HR-V | 对照欧版HR-V，模型进气口、尾灯及后侧窗分区不清，轮组简化 | [前斜](../public/media/rendered-cars/car323-front-left.webp) · [侧面](../public/media/rendered-cars/car323-side.webp) |
| CAR324 | 本田 WR-V | 玻璃和前中网分色偏平，雾灯、轮圈和门板结构不清 | [前斜](../public/media/rendered-cars/car324-front-left.webp) · [侧面](../public/media/rendered-cars/car324-side.webp) |
| CAR325 | 现代 雅尊 | 格栅、尾灯与后视镜缺少可辨细节，侧窗为大色块 | [前斜](../public/media/rendered-cars/car325-front-left.webp) · [侧面](../public/media/rendered-cars/car325-side.webp) |
| CAR326 | 现代 HB20 | 头灯和前后翼子板有折面，车尾缺少反光灯和下包围分色 | [前斜](../public/media/rendered-cars/car326-front-left.webp) · [侧面](../public/media/rendered-cars/car326-side.webp) |
| CAR327 | 江淮 同悦 RS | 车窗和前后灯均近纯色，侧门细节和轮组不符合参考 | [前斜](../public/media/rendered-cars/car327-front-left.webp) · [侧面](../public/media/rendered-cars/car327-side.webp) |
| CAR328 | 捷豹 XJ | 车窗近纯色，镀铬窗框、圆灯与前保险杠细节不足 | [前斜](../public/media/rendered-cars/car328-front-left.webp) · [侧面](../public/media/rendered-cars/car328-side.webp) |
| CAR329 | 吉普 自由人 | 有改装格栅与黑色大包围，立柱和车窗方块化，缺失原厂分区 | [前斜](../public/media/rendered-cars/car329-front-left.webp) · [侧面](../public/media/rendered-cars/car329-side.webp) |
| CAR330 | 拉达 2107 | 侧窗有不自然遮挡，车头和尾灯分区不足，前后保险杠过度简化 | [前斜](../public/media/rendered-cars/car330-front-left.webp) · [侧面](../public/media/rendered-cars/car330-side.webp) |
| CAR331 | 路虎 卫士 110 | 对照老款卫士110，车窗成片，车身、轮拱及格栅均为简单几何块 | [前斜](../public/media/rendered-cars/car331-front-left.webp) · [侧面](../public/media/rendered-cars/car331-side.webp) |
| CAR332 | 路虎 揽胜运动版 | 前保险杠缺少明显两侧进气口，轮圈和尾灯材质被简化 | [前斜](../public/media/rendered-cars/car332-front-left.webp) · [侧面](../public/media/rendered-cars/car332-side.webp) |
| CAR333 | 路虎 揽胜星脉 | 双色车顶和前后灯基本可辨，但车窗近乎实心，门板与轮拱有不自然折面 | [前斜](../public/media/rendered-cars/car333-front-left.webp) · [侧面](../public/media/rendered-cars/car333-side.webp) |
| CAR334 | 林肯 Continental Mark V | 双门长车身与小圆窗可识别，但车窗近乎空洞，灯组和车尾过简 | [前斜](../public/media/rendered-cars/car334-front-left.webp) · [侧面](../public/media/rendered-cars/car334-side.webp) |
| CAR335 | 迷你 Countryman | 车顶、车窗近纯色，轮毂过于简单，格栅和下进气口缺乏层次 | [前斜](../public/media/rendered-cars/car335-front-left.webp) · [侧面](../public/media/rendered-cars/car335-side.webp) |
| CAR336 | 三菱 L200 | 双排和弧形货厢接缝可辨，但尾灯、玻璃、前脸和车轮都明显简化 | [前斜](../public/media/rendered-cars/car336-front-left.webp) · [侧面](../public/media/rendered-cars/car336-side.webp) |
| CAR337 | 三菱 帕杰罗 | 短轴和外挂备胎相符，但轮拱和门窗为直切块面，尾灯细节不足 | [前斜](../public/media/rendered-cars/car337-front-left.webp) · [侧面](../public/media/rendered-cars/car337-side.webp) |
| CAR338 | 日产 轩逸 | 对照轩逸B17，车身有三角折面，轮组细节不足，源名称为Sentra且地区配置不明 | [前斜](../public/media/rendered-cars/car338-front-left.webp) · [侧面](../public/media/rendered-cars/car338-side.webp) |
| CAR339 | 日产 骐达 | 对照2011款骐达，灯仓与尾灯近纯色，车窗深黑，通用轮圈细节不足 | [前斜](../public/media/rendered-cars/car339-front-left.webp) · [侧面](../public/media/rendered-cars/car339-side.webp) |
| CAR341 | 雷诺 9 Broadway | 车窗、灯罩和细条保险杠简化成大色块，车轮像通用占位件 | [前斜](../public/media/rendered-cars/car341-front-left.webp) · [侧面](../public/media/rendered-cars/car341-side.webp) |
| CAR342 | 雷诺 Logan | 车门与轮眉有突兀折面，灯组、玻璃和后牌照缺少层次 | [前斜](../public/media/rendered-cars/car342-front-left.webp) · [侧面](../public/media/rendered-cars/car342-side.webp) |
| CAR343 | 雷诺 Twingo | 半圆前灯可辨，但整片黑窗、车门、轮毂和后灯过度简化 | [前斜](../public/media/rendered-cars/car343-front-left.webp) · [侧面](../public/media/rendered-cars/car343-side.webp) |
| CAR344 | 丰田 卡罗拉锐放 | 车门及后侧围出现不自然凹折，车窗无内景，下格栅缺乏细节 | [前斜](../public/media/rendered-cars/car344-front-left.webp) · [侧面](../public/media/rendered-cars/car344-side.webp) |
| CAR345 | 大众 Apollo | 车头被压成直线，格栅灯具及尾部近乎没有细节，源标题混用Verona | [前斜](../public/media/rendered-cars/car345-front-left.webp) · [侧面](../public/media/rendered-cars/car345-side.webp) |
| CAR346 | 大众 Saveiro | 短货厢配运动拉花和防滚架，侧窗与驾驶室长度和所选实拍不同，具体版本未核准 | [前斜](../public/media/rendered-cars/car346-front-left.webp) · [侧面](../public/media/rendered-cars/car346-side.webp) |
| CAR347 | 沃尔沃 PV654 | 车身与前围被切成大块面，轮拱、窗框和备胎细节不足 | [前斜](../public/media/rendered-cars/car347-front-left.webp) · [侧面](../public/media/rendered-cars/car347-side.webp) |
| CAR348 | 沃尔沃 S60 R | 前格栅和灯体过于平面，车窗不透，门板和轮眉有不自然反光 | [前斜](../public/media/rendered-cars/car348-front-left.webp) · [侧面](../public/media/rendered-cars/car348-side.webp) |
| CAR349 | 沃尔沃 V40 旅行版 | 尾灯造型和分色、前脸细节与实车不符，车门近似光板 | [前斜](../public/media/rendered-cars/car349-front-left.webp) · [侧面](../public/media/rendered-cars/car349-side.webp) |
