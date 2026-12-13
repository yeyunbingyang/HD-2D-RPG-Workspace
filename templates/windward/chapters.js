export const art=[
 ['HD-2D','像素初境','像素枫林映入流水，木桥通向山间客栈。','HD-2D'],
 ['体素','方寸叠影','枝叶层层堆叠，方块勾出树冠的厚度。','VOXEL'],
 ['低多边形','折面成峰','三角面勾勒山势，光色在棱角间分明。','LOW POLY'],
 ['青绿绘景','青绿设色','沿山势铺染青绿，用细线勾出屋脊。','INK & MINERAL'],
 ['光影渲染','浮光掠影','林叶渐密，微风揉碎河面上的倒影。','LIGHT & MIST'],
 ['电影质感','万象归真','回到桥头，看灯火与远山一起落入水中。','CINEMATIC']
];
export const steps=[
 ['地形网格','一张可以走到远方的网','把地面划成边长 48 米的方块。每个顶点用世界坐标查询高度，相邻两块共用边缘的采样位置。镜头向前走，脚下的网格就跟着更新。向后走时，相同坐标仍会生成相同的山脊。','world.js · groundTile',`const x = x0 + i * step
const z = z0 + j * step
const y = localHeight(x, z, stage)
pos.push(x, y, z)`],
 ['水土着色','让低处汇成一条河','桥边的河道和台地按构图塑形，远处叠加不同尺度的噪声。坡度、高度和湿地分布决定石岸与草坡的颜色。水面铺在海拔 −1.45 米处，山谷低于它的地方自然成了河湖。','water.js · water',`const level = -1.45
mesh.position.y = level
mesh.position.set(camera.position.x,
                  level, camera.position.z)`],
 ['草木生长','一棵枫树的两种画法','近看树冠边缘，每一簇红叶都是程序画出的色块。初境里，整棵树是一张随视角转动的透明像素画。进入立体阶段后，程序用分枝与叶簇搭出树冠。同种树共享模型，只记录各自的位置、朝向和大小。','world.js · scatterTile',`dummy.position.set(x, y, z)
dummy.scale.setScalar(h)
dummy.updateMatrix()
batch.setMatrixAt(i, dummy.matrix)`],
 ['桥与客栈','从一块木板到重檐客栈','木桥、客栈和塔楼都从顶点开始。程序用三角形拼起廊柱和弯曲的屋面，再逐段加上瓦脊、窗格与灯笼。桥面木纹和栏杆斜影预先画进纹理，让移动镜头时的细节保持稳定。','architecture.js · quad',`function quad(A, B, C, D, c, d=c,
              e=c, f=d) {
  tri(A, B, C, c, d, f)
  tri(A, C, D, c, f, e)
}`],
 ['舟与荷','水上有两种节奏','乌篷船沿着船身切成一连串截面，船头逐渐收窄、上翘，竹篾弯成半圆，搭起船篷。船身上的起伏和侧倾使用不同周期。荷叶则按各自的位置错开相位，花瓣从外向内分三层收拢。在「定点观景」里选荷塘，可以贴近水面看花。','world.js · animate',`boat.position.y = -1.46 + .047 * sin(t * 1.35)
boat.rotation.z = .018 * cos(t * 1.4)
boat.rotation.x = .023 * sin(.84 * t)
for (let o of soft) o.userData.animate(t)`],
 ['光雾合成','最后一笔落在水面','天空画在环绕镜头的圆柱内壁。初境与最后两幕用一台镜像相机从水下观察岸上景物，着色器用流动的噪声扭动倒影。最后再让风景动起来。枫林落叶，江南飘雨，青绿仙山里有飞鹤和悬瀑，盛唐灯夜会升起天灯，水墨江山只留一点朱色。右上角可以开启程序合成的琴声和流水声。','water.js · fragmentShader',`vec2 st = .5 + .5 * projected.xy
          / projected.w + duv;
vec3 reflectedLight =
  texture2D(reflected,
            clamp(st, .003, .997)).rgb;`]
];
