import './flowers.css';
import {useState} from 'react';
import {Flower2, RotateCcw} from 'lucide-react';
import {audio} from '../services/audio';

const flowers = [
  {name:'向日葵', petals:'#ffbf20', middle:'#814011'},
  {name:'小雏菊', petals:'#fffdf3', middle:'#e9a223'},
  {name:'粉色花', petals:'#ff8496', middle:'#ffdf6e'},
];

function Bloom({index}: {index:number}) {
  const {petals,middle}=flowers[index];
  return <g stroke="#84471e" strokeWidth="0.7">
    {Array.from({length:10},(_,i)=><ellipse key={i} cy="-10" rx="4" ry="9" fill={petals} transform={'rotate('+i*36+')'}/>)}
    <circle r="7" fill={middle}/>
  </g>;
}

// A free arrangement after the ending. It never changes reading or relay progress.
export function FlowerVase({standalone = false}: {standalone?: boolean}) {
  const [picked,setPicked]=useState<number[]>([]);
  const [open,setOpen]=useState(standalone);
  const full = picked.length === 3;
  return <section className="flower-vase" data-complete={full} aria-label="插花游戏">
    {!standalone && <button type="button" className="flower-open" aria-expanded={open} onClick={()=>{
      if (!open) audio.label('挑三朵花，插进花瓶吧。');
      setOpen(!open);
    }}><Flower2/>{open?'收起花瓶':'一起插花'}</button>}
    {open && <div className="flower-work">
      <svg role="img" aria-label={'花瓶里有'+picked.length+'朵花'} viewBox="0 0 260 159">
        <ellipse cx="130" cy="144" rx="59" ry="8" fill="#26534d33"/>
        {picked.map((index,i)=>{
          const x=[130,81,179][i],y=i?52:25;
          return <g key={i}>
            <path d={`M130 122 Q${x} 86 ${x} ${y}`} fill="none" stroke="#286748" strokeWidth="4"/>
            <ellipse cx={x+12} cy={y+26} rx="13" ry="5" transform={`rotate(-28 ${x+12} ${y+26})`} fill="#5d9631"/>
            <g transform={`translate(${x} ${y}) scale(1.3)`}><Bloom index={index}/></g>
          </g>;
        })}
        <path d="M105 90 Q113 102 102 112 Q84 130 111 144 H149 Q176 130 158 112 Q147 102 155 90 Z" fill="#409ca7" stroke="#155660" strokeWidth="3"/>
        <rect x="100" y="85" width="60" height="10" rx="5" fill="#77d5cb" stroke="#155660" strokeWidth="3"/>
        <path d="M124 120 Q117 108 112 119 Q110 125 130 136 Q149 124 146 117 Q141 108 130 120Z" fill="#fff2ba"/>
      </svg>
      <strong role="status">{full ? '插花完成！三朵花插好啦，送给小鸭吧。' : '点一朵花，插进花瓶 · '+picked.length+' / 3'}</strong>
      <div>{flowers.map(({name},index)=><button key={index} type="button" disabled={full} onClick={()=>{
        setPicked([...picked,index]);
        audio.label(picked.length===2?'插花完成！三朵花插好啦！':name);
      }}><svg viewBox="-21 -21 42 42" aria-hidden="true"><Bloom index={index}/></svg>{name}</button>)}</div>
      <button type="button" onClick={()=>setPicked([])}><RotateCcw size={17}/>重新插花</button>
    </div>}
  </section>;
}

export function FlowerRoom({origin}: {origin: string | null}) {
  const area = origin && ['shelf', 'picnic', 'studio', 'bridge', 'garage', 'tow', 'wheels', 'ramp', 'crossing'].includes(origin)
    ? origin : undefined;
  const back = origin === 'parent' ? '#/parent' : !origin ? '#/stories'
    : '#/explore/atlas' + (area ? '?area=' + area : '');
  return <div className="flower-room">
    <h1><Flower2 aria-hidden="true"/>插花</h1>
    <p>选三朵喜欢的花，插进花瓶送给小鸭。</p>
    <FlowerVase standalone />
    <nav>
      <a href={back}>{origin === 'parent' ? '回家长区' : !origin || area === 'shelf' ? '回绘本架' : '回地图'}</a>
      <a href="#/stories/ST09?step=0">读《带一包种子去公园》</a>
    </nav>
  </div>;
}
