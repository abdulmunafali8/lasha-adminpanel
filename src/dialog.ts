export function askConfirm(msg:string, _opts?:{danger?:boolean}):Promise<boolean>{
  return Promise.resolve(window.confirm(msg));
}
export function askPrompt(msg:string, def?:string):Promise<string|null>{
  const v=window.prompt(msg, def??"");
  return Promise.resolve(v===null?null:v);
}
