import {content,getActivity,type ActivityId} from './content';
import {activityOrder as path} from './activity-order';

// Invitations connect every activity, but never force navigation or rate a child.
export function nextInvitation(id:ActivityId,carId:string){
 const index=path.indexOf(id),next=index>=0?getActivity(path[index+1]):undefined;
 if(!next)return {href:'#/garage',picture:'garage',label:'把今天的小作品带回车库',goal:'把今天的小作品带回车库。'};
 const chosen=next.carIds.includes(carId)?carId:next.carIds[0];
 return {href:`#/play/${next.id}?car=${chosen}`,picture:next.id,title:next.title,label:`接着玩：${next.title}`,goal:next.goal};
}
export function activityPath(){return path.filter(id=>content.activities.some(a=>a.id===id));}
