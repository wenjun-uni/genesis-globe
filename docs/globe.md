# 数字地球与地图素材

## 交互与空间含义

拖动旋转，滚轮或双指缩放，单击有档案的国家或地区，双击定位。聚焦地图后可用方向键、加减键和 Home 键。二维模式使用等距圆柱投影，高纬面积放大。三维模式按正交投影求视线与球面的交点。两种模式都把点击位置反算到经纬度，再对实际多边形及内洞做包含判断。外接矩形只用于筛选候选和确定飞行镜头中心。狭长、多岛或跨日期变更线的地区，镜头中心可能位于境外。小岛建议通过搜索进入。

国家着色使用所选指标在当前年份的国别数值。无数据区域保留底图。夜灯、海底阴影和纹理明暗不代表所选统计指标。底图、边界与夜灯在所有年份均固定。地理边界是小比例尺示意，不能用于确定主权、测绘或导航。发布到特定地区前应核查当地地图规范。

## 来源与使用条件

素材于 2026 年 12 月 6 日取得。项目随附经过缩放、调色和压缩的衍生贴图。下列机构未参与产品背书。

- [NASA Earth Observatory，Blue Marble Next Generation](https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-topography-bathymetry/) 的 2004 年 7 月全球合成图，含地形和海底阴影，原图 5400 × 2700。署名 Reto Stöckli、NASA Earth Observatory 及 Blue Marble 团队。
- [NASA Earth Observatory，Black Marble 2016](https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/) 的全球灰度夜光合成图，原图 13500 × 6750，数据来自 NASA 与 NOAA 的 Suomi NPP VIIRS。夜光经过非线性增亮、暖色映射和光晕处理，不能反推辐射强度。署名 NASA Earth Observatory、Joshua Stevens、Miguel Román 与 Black Marble 团队。
- NASA 自制科学图像一般可用于信息和教育用途，应保留出处，避免暗示认可。具体使用受 [NASA 媒体使用指南](https://www.nasa.gov/nasa-brand-center/images-and-media/) 及原图第三方权利声明约束。项目未使用 NASA 徽标。
- [Natural Earth，Admin 0 Countries，1:50m，5.1.1](https://www.naturalearthdata.com/downloads/50m-cultural-vectors/50m-admin-0-countries-2/) 按其[使用条款](https://www.naturalearthdata.com/about/terms-of-use/)属于公有领域。坐标按 0.0001 度整数存储，这一精度仅描述编码。部分特殊区域按统计代码合并，详见脚本。部分微型地区无可用面，边界和统计覆盖可能不同。

## 实现与限制

WebGL 2 着色器直接求球面交点，以菲涅耳式边缘亮度和指数衰减模拟大气。光源随时间缓慢变化，明暗分布以观察方向构图，未计算真实日照时刻。星空、尘带与漂移薄云均由固定种子的程序纹理生成，仅作视觉示意。地形没有几何高程，薄云没有体积散射。

高画质使用 4096 × 2048，低画质使用 2048 × 1024。自动模式根据窗口和可用设备信息选择。WebGL 2 不可用时，Canvas 软件光栅化保留可旋转球体、选区和图层，长边限制为 820 像素，采用固定夜景。二维地图直接合成夜景与统计图层。素材均来自本地静态目录。

## 重建与测试

应用运行无需 Python。需要重建素材时，在项目目录安装 Pillow、NumPy、pyshp，执行 `python scripts/earth.py`。可把 EARTH_CACHE 设为已存在的缓存目录。外部发布者可能更新文件，随项目发布的素材对应上述版本。

`node --test tests/earth.test.js` 检查逆投影、日期变更线、色阶端点和几何数据。`node tests/earth-browser.mjs` 临时启动本地 Vite，使用 Playwright 和已安装的 Chrome 分别验证 WebGL 2 与禁用 WebGL 的路径，包括缩放、拖动、球面选择、二维着色像素和同位置点击。自动测试使用 SwiftShader 验证着色器，不衡量独立显卡性能。
