// Zero-valued CLICK_EVENT may be omitted on the protobuf wire.
// System taps need a real touch source: source-less sys envelopes may be IMU/status events.
export function decodeGesture(e){
 if(!e||e.audioEvent||e.menuItemClickEvent)return null;
 const envelopes=[e.sysEvent,e.textEvent,e.listEvent].filter(Boolean);
 for(const type of [7,6,5,4,3,1,2])if(envelopes.some(x=>Number(x.eventType)===type&&x.eventType!=null))return type;
 const sys=e.sysEvent;
 if(sys&&!sys.imuData&&[1,2,3].includes(Number(sys.eventSource))&&(sys.eventType==null||Number(sys.eventType)===0))return 0;
 if([e.textEvent,e.listEvent].some(x=>x&&(x.eventType==null||Number(x.eventType)===0)))return 0;
 return null;
}
