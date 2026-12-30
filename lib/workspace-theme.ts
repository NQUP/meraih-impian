export const WORKSPACE_THEME_COOKIE="mi_workspace_theme";
export type WorkspaceTheme="soft"|"dark";
export function parseWorkspaceTheme(value:unknown):WorkspaceTheme{
 return value==="dark"?"dark":"soft";
}
export function workspaceThemeCookie(theme:WorkspaceTheme,secure:boolean){
 return WORKSPACE_THEME_COOKIE+"="+parseWorkspaceTheme(theme)+"; Path=/; Max-Age=31536000; SameSite=Lax"+(secure?"; Secure":"");
}
