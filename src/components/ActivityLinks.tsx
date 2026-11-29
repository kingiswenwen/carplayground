import {activeCar} from '../domain/active-car';
import {getActivity, type ActivityId} from '../domain/content';
import {activityHref, teachingActions} from '../domain/town';
import {PlayPicture} from './PlayPicture';
import {ArrowRight} from './TownIcons';

export function ActivityLinks({ids, carId = activeCar()}: {ids: readonly ActivityId[]; carId?: string}) {
  return <div className="activity-links picture-activities">
    {ids.map(getActivity).filter(activity => activity !== undefined).map(activity =>
      <a href={activityHref(activity.id, carId)} className={`activity-link picture-activity play-${activity.id}`}
        key={activity.id} aria-label={activity.title}>
        <PlayPicture id={activity.id}/>
        <span className="town-activity-caption">
          <strong>{activity.title}</strong>
          <small>{teachingActions[activity.id]}</small>
          <ArrowRight aria-hidden="true"/>
        </span>
      </a>
    )}
  </div>;
}
