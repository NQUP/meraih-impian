// Synchronous lock: unlike React state, it blocks two events in the same turn.
export function createSubmissionGate(){
 let locked=false;
 return {
  acquire(){if(locked)return false;locked=true;return true;},
  release(){locked=false;},
  isLocked(){return locked;},
 };
}
