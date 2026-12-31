export function sessionDeviceLabel(agent:string){
 const os=/Android/i.test(agent)?"Android":/iPhone|iPad|iPod/i.test(agent)?"iOS/iPadOS":/Windows/i.test(agent)?"Windows":/Macintosh|Mac OS/i.test(agent)?"macOS":/Linux/i.test(agent)?"Linux":"Perangkat lain";
 const browser=/Edg(?:e|A|iOS)?\//i.test(agent)?"Edge":/OPR\//i.test(agent)?"Opera":/Firefox|FxiOS/i.test(agent)?"Firefox":/Chrome|CriOS/i.test(agent)?"Chrome":/Safari/i.test(agent)?"Safari":"Browser lain";
 return browser+" · "+os;
}
