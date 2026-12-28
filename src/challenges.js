// Open-ended tasks remain separate from the reproducible 12-point exam.
;(function(root){
const prompts=[
 ['pelican','鹈鹕骑行','空间与动画',
 '请从零绘制一只正在骑自行车的鹈鹕。只输出一个独立 SVG，使用 SVG 原生动画或内嵌 CSS，无脚本、位图、外链或外部字体。侧面视角，鹈鹕有长喙和喉囊，坐在车座上，翅膀搭住车把。双脚踩在相对的踏板上，腿随踏板弯曲。每踩一整圈车轮向前转两圈。沿海岸前进，体现景深和相对运动，能连续播放。别写解释。',
 ['长喙和喉囊清晰，身体坐在车座上','翅膀接触车把，车架与轮轴连接合理','双脚始终跟着相对的踏板，膝盖有弯曲','轮子向前转，曲柄与车轮转速比为 1∶2','近景比远景移动快，循环没有明显跳变']],
 ['hex','旋转六边形','物理模拟',
 '写一个自包含 HTML，内联 CSS 与 JavaScript，不加载任何外部资源。绘制绕中心顺时针每 6 秒转一圈的正六边形，内有一颗有半径的小球，受竖直向下的重力影响。考虑碰撞点的墙面速度、反弹损耗和轻微阻尼，避免高速穿墙。允许暂停、继续和复位。只返回完整 HTML。',
 ['六边形匀速顺时针自转，每圈约 6 秒','小球离壁后受重力，自由飞行轨迹弯曲','以接触点的相对速度处理反弹，并有能量损耗','连续运行 30 秒，不穿墙、不粘在角上','暂停和继续有效，复位能还原初始状态']],
 ['timer','专注计时器','应用编程',
 '编写一个可离线打开的单文件 HTML 专注计时器。支持设置 1–60 分钟整数时长、开始、暂停、继续、重置。运行时禁改时长，后台切换后不能明显漂移。到时显示完成，不能变成负数。手机上也能用键盘和触控正常操作。无外部依赖，只输出完整 HTML。',
 ['能设置 1–60 分钟，拦截小数和越界值','暂停冻结时间，继续接着计时，运行中不能改时长','重置回到设定值，连续操作不会叠加定时器','切换标签页后计时正确，到时停在 00:00 并显示完成','手机布局不溢出，控件可触控也可用键盘']],
 ['interview','长访谈取证','长文本理解',PelicanInterview.prompt,PelicanInterview.criteria]
]
const thumb=(s,bg)=>`<svg viewBox="0 0 260 106" width="260" height="106" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round"><path fill="${bg}" d="M0 0h260v106H0z"/>${s}</svg>`
const arts=[
 thumb('<circle cx="203" cy="28" r="16" fill="#ffdc70"/><path d="M0 77Q64 63 124 77T260 77V106H0" fill="#69c3ca"/><path d="M0 88Q62 74 114 90T260 88V106H0" fill="#38a9b8"/><g stroke="#163849" stroke-width="3.4"><path fill="#fffdee" d="M60 116Q78 81 75 49Q83 21 115 26L134 57L103 81L114 109Z"/><path d="M118 52C120 106 176 76 205 62L138 45Z" fill="#ff8448"/><path d="M120 52Q133 38 204 59Q213 62 208 68L203 62Q158 62 120 52Z" fill="#ffca4d"/><path fill="#0ea89d" d="M64 47Q63 8 98 9Q125 9 133 33L153 36Q131 33 100 45Q80 54 64 47Z"/><path d="M97 14Q109 15 116 29" fill="none" stroke="#ffe8ae" stroke-width="5"/><path d="M72 77L106 86L110 99L66 89Q38 97 15 81Q44 85 72 77Z" fill="#fc5234"/></g><circle cx="108" cy="54" r="5" fill="#143343"/><circle cx="109" cy="52" r="1.5" fill="white"/>','#bceafa'),
 thumb('<g fill="none" stroke="#187b76" stroke-width="4"><path d="M76 66L94 14L149 4L184 46L166 97L111 106Z"/><path d="M67 41Q75 18 81 16M189 74L181 92" stroke-width="2"/></g><path d="M99 66Q128 17 151 75" fill="none" stroke="#70bcad" stroke-width="3" stroke-dasharray="3 6"/><circle cx="148" cy="64" r="13" fill="#ff8548" stroke="#833e22" stroke-width="2"/><circle cx="144" cy="60" r="4" fill="#ffd895"/>','#ccefe6'),
 thumb('<g stroke="#763f29" stroke-width="3.3"><rect x="120" y="9" width="20" height="9" fill="#fb9b51" rx="4"/><path d="M130 19v7M161 33l7-7"/><circle cx="130" cy="64" r="40" fill="#ff8454"/><circle cx="130" cy="64" r="31" fill="#fff9e9"/><path d="M130 41v23l14 6" fill="none"/><circle cx="130" cy="64" r="2"/><path d="M75 50L62 45M185 50L198 45M76 64H57M184 64H203"/></g>','#ffe4c5'),
 thumb('<g stroke="#56528f" stroke-width="3"><rect x="87" y="22" width="74" height="92" rx="6" transform="rotate(-11 124 46)" fill="#b9b9eb"/><rect x="99" y="14" width="72" height="88" rx="6" fill="#fffdf6"/><path d="M113 32h42M113 45h30M113 58h19M113 71h13M113 84h26"/><circle cx="161" cy="65" r="21" fill="#b8e4f8" fill-opacity=".9"/><path d="M176 80l19 19" stroke-width="8"/><path d="M152 65l7 6 12-14" fill="none"/></g>','#e5e5ff')
]
const items=prompts.map(([kind,title,group,prompt,criteria],i)=>({kind,title,group,prompt,criteria,art:arts[i]}))
function timer(el){
 el.innerHTML=`<div class="timer"><span>专注时间</span><strong>25:00</strong><div><label>时长（分钟）<input aria-label="分钟" type="number" min="1" max="60" step="1" value="25"></label></div><div class="actions"><button class="btn primary" type="button">开始</button><button class="btn" type="button">重置</button></div></div>`
 const [toggle,reset]=el.querySelectorAll('button'),num=el.querySelector('input'),label=el.querySelector('span'),clock=el.querySelector('strong')
 let remain=1500000,until=0,id=0,started=false
 function paint(){const sec=Math.ceil(remain/1000);clock.textContent=[Math.floor(sec/60),sec%60].map(x=>String(x).padStart(2,'0')).join(':')}
 function stop(){clearInterval(id);id=0}
 function tick(){
   remain=Math.max(0,until-Date.now());paint()
   if(!remain){stop();label.textContent='已完成';num.disabled=false;started=false;toggle.textContent='再来一次'}
 }
 function init(){stop();started=false;num.disabled=false;toggle.textContent='开始';toggle.disabled=!num.value||!num.validity.valid;label.textContent=toggle.disabled?'请输入 1–60 的整数':'专注时间';if(!toggle.disabled){remain=Number(num.value)*60000;paint()}}
 function pause(){if(id){tick();stop();if(remain){toggle.textContent='继续';label.textContent='已暂停'}}}
 function play(){if(id||toggle.disabled)return;if(!started)init();if(toggle.disabled)return;started=true;until=Date.now()+remain;id=setInterval(tick,150);toggle.textContent='暂停';label.textContent='专注中';num.disabled=true}
 toggle.onclick=()=>id?pause():play();reset.onclick=init;num.oninput=init
 return {play,pause,reset:init,destroy:stop}
}
root.PelicanChallenges={items,timer}
})(globalThis)
