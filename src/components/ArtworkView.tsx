import {useState} from 'react';
import {getDisplayCar} from '../domain/content';
import type {Creation, Mark} from '../services/storage';
import {getMarkIllustration} from '../visual/saved-artwork';
import {paintMarkPreview} from '../visual/paint-mark';
import {CarImage} from './CarImage';

function ArtworkMark({mark}:{mark:Mark}){
 const [failed,setFailed]=useState(false);
 const style={left:`${mark.x*100}%`,top:`${mark.y*100}%`};
 const sticker=getMarkIllustration(mark);
 const className=`art-mark mark-${mark.shape}`;
 return sticker&&!failed
  ?<img className={className} alt="" src={sticker.url} onError={()=>setFailed(true)}
    style={{...style,width:'12%',aspectRatio:'1',objectFit:'contain',filter:sticker.filter}}/>
  :<img className={className} alt="" src={paintMarkPreview(mark.shape,mark.color)}
    style={{...style,width:'5.33%',aspectRatio:'1',objectFit:'contain'}}/>;
}
export function ArtworkView({creation}:{creation:Creation}){
 if(creation.proof?.startsWith('data:image/jpeg;base64,/9j/'))return (
  <div className={'artwork '+creation.kind} style={{background:creation.background,aspectRatio:'1152/652'}}>
   <img alt={creation.caption} src={creation.proof} style={{width:'100%',height:'100%',objectFit:'contain'}}/>
  </div>
 );
 const car=getDisplayCar(creation.carId);
 return <div className={`artwork ${creation.kind}`} style={{background:creation.background}}>
  {creation.kind==='poster'&&<>
   <span className="sr-only">{creation.caption||(car?`汽车创作 ${car.name}`:'汽车创作')}</span>
   {car?<CarImage carId={creation.carId}/>:<p className="experiment-note">这辆车已下架，作品的文字与图案仍保留。</p>}
  </>}
  {creation.marks.map((mark,i)=><ArtworkMark key={i} mark={mark}/>)}
 </div>;
}
